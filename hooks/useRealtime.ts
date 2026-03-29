'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useChatStore } from '@/store/chatStore'
import { useAuthStore } from '@/store/authStore'
import { decryptMessage, loadPrivateKey, deriveEncryptionKey, importPublicKeyFromJwk } from '@/lib/crypto'
import { base64ToArrayBuffer } from '@/lib/crypto/utils'

export function useRealtime(passphrase: string | null) {
  const { user } = useAuthStore()
  const { addMessage } = useChatStore()

  useEffect(() => {
    if (!user || !passphrase) return

    const supabase = createClient()

    // Listen to new messages
    const channel = supabase
      .channel('realtime_messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages'
        },
        async (payload) => {
          const rawMsg = payload.new
          
          try {
            // Decrypt the message
            // 1. Load our private key
            const privateKey = await loadPrivateKey(user.id, passphrase)
            
            // 2. Parse sender public key
            const senderJwk = JSON.parse(rawMsg.sender_public_key)
            const senderPubKey = await importPublicKeyFromJwk(senderJwk)
            
            // 3. Re-derive the shared secret encryption key
            const salt = base64ToArrayBuffer(rawMsg.salt)
            const sharedKey = await deriveEncryptionKey(privateKey, senderPubKey, new Uint8Array(salt))
            
            // 4. Decrypt ciphertext
            const plaintext = await decryptMessage(sharedKey, rawMsg.ciphertext, rawMsg.iv)
            
            // 5. Add to store
            addMessage(rawMsg.conversation_id, {
              id: rawMsg.id,
              conversation_id: rawMsg.conversation_id,
              sender_id: rawMsg.sender_id,
              plaintext,
              created_at: rawMsg.created_at
            })
          } catch (err) {
            console.error("Failed to decrypt real-time message:", err)
            // Still add it so user knows they received something, but mark as error
            addMessage(rawMsg.conversation_id, {
              id: rawMsg.id,
              conversation_id: rawMsg.conversation_id,
              sender_id: rawMsg.sender_id,
              plaintext: "🔐 [Unable to decrypt message]",
              created_at: rawMsg.created_at
            })
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, passphrase, addMessage])
}
