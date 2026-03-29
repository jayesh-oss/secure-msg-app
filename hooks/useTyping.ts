'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/authStore'

export function useTyping(conversationId: string) {
  const { user } = useAuthStore()
  const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({})
  const [channel, setChannel] = useState<any>(null)

  useEffect(() => {
    if (!user || !conversationId) return

    const supabase = createClient()
    const ch = supabase.channel(`typing:${conversationId}`)

    ch.on(
      'broadcast',
      { event: 'typing' },
      ({ payload }) => {
        if (payload.userId === user.id) return // ignore my own typing
        
        setTypingUsers((prev) => ({
          ...prev,
          [payload.userId]: payload.isTyping,
        }))
      }
    ).subscribe()

    setChannel(ch)

    return () => {
      supabase.removeChannel(ch)
    }
  }, [user, conversationId])

  const setTyping = useCallback((isTyping: boolean) => {
    if (!channel || !user) return
    channel.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId: user.id, isTyping },
    })
  }, [channel, user])

  return { typingUsers, setTyping }
}
