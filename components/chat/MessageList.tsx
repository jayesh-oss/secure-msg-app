'use client'

import { useEffect, useRef, useState } from 'react'
import MessageBubble from './MessageBubble'
import { Message } from '@/store/chatStore'
import { ShieldAlert } from 'lucide-react'

export default function MessageList({ messages, currentUserId }: { messages: Message[], currentUserId: string }) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  if (!messages || messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-400">
        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4">
          <ShieldAlert className="w-8 h-8 text-white/40" />
        </div>
        <p className="mb-1">This is the beginning of a secure conversation.</p>
        <p className="text-xs opacity-60 max-w-sm">
          Messages are protected by ECDH P-256 and AES-GCM. Not even the server can read them.
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {messages.map((msg) => (
        <MessageBubble 
          key={msg.id} 
          text={msg.plaintext} 
          isOwn={msg.sender_id === currentUserId} 
          timestamp={msg.created_at} 
        />
      ))}
      <div ref={bottomRef} className="h-4" />
    </div>
  )
}
