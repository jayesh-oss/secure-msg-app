'use client'

import { useState, useCallback, useEffect } from 'react'
import { useChatStore } from '@/store/chatStore'
import { useAuthStore } from '@/store/authStore'
import { createClient } from '@/lib/supabase/client'
import { loadPrivateKey, getStoredPublicKey, importPublicKeyFromJwk, deriveEncryptionKey, encryptMessage, decryptMessage, arrayBufferToBase64, base64ToArrayBuffer } from '@/lib/crypto'
import { usePresence } from '@/hooks/usePresence'
import { useTyping } from '@/hooks/useTyping'
import MessageList from './MessageList'
import MessageInput from './MessageInput'
import { Loader2 } from 'lucide-react'

// Passphrase prompt modal (In a real app, this should be a proper global modal)
function PassphrasePrompt({ onSubmit }: { onSubmit: (pass: string) => void }) {
  const [pass, setPass] = useState('')
  return (
    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
      <div className="bg-background glass-panel p-6 rounded-2xl max-w-sm w-full border border-white/10 space-y-4 shadow-2xl">
        <h3 className="text-lg font-semibold text-white">Unlock Keys</h3>
        <p className="text-sm text-gray-400">Enter your key passphrase to decrypt this session.</p>
        <input 
          type="password"
          className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          placeholder="Passphrase"
          autoFocus
        />
        <button 
          onClick={() => onSubmit(pass)}
          className="w-full bg-blue-600 text-white rounded-xl py-2 font-medium"
        >
          Unlock
        </button>
      </div>
    </div>
  )
}

export default function ChatContainer({ conversationId, recipientId, currentUserId }: { conversationId: string, recipientId: string, currentUserId: string }) {
  const { messages, addMessage, conversations, setMessages } = useChatStore()
  const { privateKeyLoaded, setPrivateKeyLoaded } = useAuthStore()
  const [passphrase, setPassphrase] = useState<string | null>(null)
  const [loadingKeys, setLoadingKeys] = useState(false)
  const [error, setError] = useState('')
  const [localConv, setLocalConv] = useState<any>(null)
  const [loadingConv, setLoadingConv] = useState(true)

  const { onlineUsers } = usePresence(conversationId)
  const { typingUsers, setTyping } = useTyping(conversationId)

  const isRecipientOnline = onlineUsers.includes(recipientId)
  const isRecipientTyping = typingUsers[recipientId] === true

  const conversationMessages = messages[conversationId] || []

  // Ensure conversation exists in DB on direct URL hit
  useEffect(() => {
    const fetchConv = async () => {
      // If store has it, use it
      const storeConv = conversations.find(c => c.id === conversationId)
      if (storeConv) {
        setLocalConv(storeConv)
        setLoadingConv(false)
        return
      }
      
      // Store is empty (race condition), fallback to DB fetch
      const supabase = createClient()
      const { data } = await supabase.from('conversations').select('id, participant_a, participant_b').eq('id', conversationId).single()
      if (data) setLocalConv(data)
      setLoadingConv(false)
    }
    fetchConv()
  }, [conversationId, conversations])

  // --- Core End-to-End Synchronization Engine ---
  // Fetches history, decrypts natively, and subscribes to remote pushes
  useEffect(() => {
    if (!privateKeyLoaded || !passphrase || !currentUserId) return

    let isMounted = true
    const supabase = createClient()
    let channel: ReturnType<typeof supabase.channel>

    const setupSecureHistory = async () => {
      try {
        setLoadingConv(true)
        
        // 1. Prepare keys for deriving symmetric shared secrets
        const { data: recipientData, error: recpErr } = await supabase
          .from('profiles')
          .select('public_key')
          .eq('id', recipientId)
          .single() as any

        if (recpErr || !recipientData || !recipientData.public_key) {
           throw new Error("Missing recipient public key")
        }
        
        const pubJwk = typeof recipientData.public_key === 'string' ? JSON.parse(recipientData.public_key) : recipientData.public_key
        const recipientPubKey = await importPublicKeyFromJwk(pubJwk)
        const myPrivateKey = await loadPrivateKey(currentUserId, passphrase)

        // Utility: decrypt individual database row
        const processRow = async (msg: any) => {
          try {
            const saltBytes = new Uint8Array(base64ToArrayBuffer(msg.salt))
            const sharedKey = await deriveEncryptionKey(myPrivateKey, recipientPubKey, saltBytes)
            const plaintext = await decryptMessage(sharedKey, msg.ciphertext, msg.iv)
            return {
              id: msg.id,
              conversation_id: msg.conversation_id,
              sender_id: msg.sender_id,
              plaintext,
              created_at: msg.created_at
            }
          } catch (e) {
            console.error("Decryption failed for msg:", msg.id, e)
            return {
              id: msg.id,
              conversation_id: msg.conversation_id,
              sender_id: msg.sender_id,
              plaintext: "*(Encrypted content unreadable)*",
              created_at: msg.created_at
            }
          }
        }

        // 2. Hydrate History
        const { data: history } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conversationId)
          .order('created_at', { ascending: true })

        if (history && isMounted) {
          const decrypted = await Promise.all(history.map(processRow))
          setMessages(conversationId, decrypted)
        }
        
        // 3. Initiate Live Listeners
        channel = supabase.channel(`messages:${conversationId}`)
          .on('postgres_changes', { 
            event: 'INSERT', 
            schema: 'public', 
            table: 'messages',
            filter: `conversation_id=eq.${conversationId}`
          }, async (payload) => {
            const newMsg = payload.new
            // Prevent duplicated optimistic UX rendering
            if (newMsg.sender_id === currentUserId) return 
            
            const processed = await processRow(newMsg)
            addMessage(conversationId, processed)
          })
          .subscribe()

        if (isMounted) setLoadingConv(false)
      } catch (err: any) {
        console.error("Sync Engine died:", err)
        if (isMounted) {
          setError("Failed to stream encrypted chat: " + (err.message || 'Unknown network logic error'))
          setLoadingConv(false)
        }
      }
    }

    setupSecureHistory()

    return () => {
      isMounted = false
      if (channel) channel.unsubscribe()
    }
  }, [privateKeyLoaded, passphrase, currentUserId, conversationId, recipientId, setMessages, addMessage])

  // Ensure keys are unlocked before interacting
  const handleUnlock = async (pass: string) => {
    if (!currentUserId) return
    setLoadingKeys(true)
    try {
      // Test the passphrase works
      await loadPrivateKey(currentUserId, pass)
      setPassphrase(pass)
      setPrivateKeyLoaded(true)
    } catch (err: any) {
      alert("Invalid passphrase or structural error: " + err.message)
    } finally {
      setLoadingKeys(false)
    }
  }

  const sendMessage = useCallback(async (text: string) => {
    try {
      if (!currentUserId || !passphrase) throw new Error("Key not loaded")

      const supabase = createClient()

      // 1. Fetch recipient's public key
      const { data: recipientData, error: recpErr } = await supabase
        .from('profiles')
        .select('public_key')
        .eq('id', recipientId)
        .single() as any

      if (recpErr || !recipientData || !recipientData.public_key) {
        throw new Error("Recipient public key not found or database blocked access.")
      }

      // 2. Load my private key
      const myPrivateKey = await loadPrivateKey(currentUserId, passphrase)
      const myPublicKeyRaw = await getStoredPublicKey(currentUserId)
      
      // 3. Import recipient's public key
      let pubJwk;
      try {
        pubJwk = typeof recipientData.public_key === 'string' ? JSON.parse(recipientData.public_key) : recipientData.public_key;
      } catch (e) {
        throw new Error("Malformed Public Key JSON in Database")
      }
      const recipientPubKey = await importPublicKeyFromJwk(pubJwk)

      // 4. Derive shared secret
      const saltBytes = crypto.getRandomValues(new Uint8Array(16))
      const sharedKey = await deriveEncryptionKey(myPrivateKey, recipientPubKey, saltBytes)

      // 5. Encrypt message
      const { ciphertext, iv } = await encryptMessage(sharedKey, text)
      const saltB64 = arrayBufferToBase64(saltBytes.buffer)

      // 6. Push to DB
      const { data: insertedMsg, error: insertError } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: currentUserId,
          ciphertext,
          iv,
          salt: saltB64,
          sender_public_key: typeof myPublicKeyRaw === 'object' ? JSON.stringify(myPublicKeyRaw) : myPublicKeyRaw
        } as any)
        .select()
        .single() as any

      if (insertError) throw new Error("Failed to insert message into DB: " + insertError.message)

      // 7. Optimistically add plaintext to local UI store
      addMessage(conversationId, {
        id: insertedMsg.id,
        conversation_id: conversationId,
        sender_id: currentUserId,
        plaintext: text,
        created_at: insertedMsg.created_at
      })
      
      setError('')
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Failed to send message securely')
    }
  }, [currentUserId, passphrase, conversationId, recipientId, addMessage])

  if (loadingConv) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-black/20 w-full h-full relative">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    )
  }

  if (!localConv && !loadingKeys && !loadingConv) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-black/20 w-full h-full relative">
        <div className="text-gray-400">Conversation not found or access denied.</div>
      </div>
    )
  }

  if (!privateKeyLoaded) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-black/20 w-full h-full relative">
        <PassphrasePrompt onSubmit={handleUnlock} />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full w-full relative z-10 bg-black/20">
      
      {/* Presence Header */}
      <div className="flex items-center gap-2 absolute top-4 right-4 z-20">
        <div className={`w-2 h-2 rounded-full ${isRecipientOnline ? 'bg-emerald-500 animate-pulse' : 'bg-gray-500'}`} />
        <span className="text-xs text-white/50">{isRecipientOnline ? 'Online' : 'Offline'}</span>
      </div>

      {/* Messages */}
      {error && (
        <div className="absolute top-16 left-4 right-4 z-30 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 text-sm animate-fade-in text-center max-w-xl mx-auto shadow-2xl backdrop-blur-md">
          {error}
        </div>
      )}
      <MessageList messages={conversationMessages} currentUserId={currentUserId} />
      
      {/* Typing Indicator */}
      {isRecipientTyping && (
        <div className="absolute bottom-20 left-4 text-xs text-white/50 animate-pulse-ring">
          Typing a secure message...
        </div>
      )}

      {/* Form Input */}
      <div onKeyDown={() => setTyping(true)} onBlur={() => setTyping(false)}>
        <MessageInput onSendMessage={sendMessage} />
      </div>
    </div>
  )
}
