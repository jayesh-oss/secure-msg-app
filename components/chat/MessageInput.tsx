'use client'

import { useState } from 'react'
import { SendHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

interface MessageInputProps {
  onSendMessage: (text: string) => Promise<void>
  disabled?: boolean
}

export default function MessageInput({ onSendMessage, disabled }: MessageInputProps) {
  const [text, setText] = useState('')
  const [isSending, setIsSending] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() || isSending) return

    setIsSending(true)
    try {
      await onSendMessage(text)
      setText('')
    } catch (err) {
      console.error("Failed to send message", err)
    } finally {
      setIsSending(false)
    }
  }

  return (
    <form 
      onSubmit={handleSubmit} 
      className="p-4 bg-background/80 backdrop-blur-xl border-t border-white/10 flex gap-2 items-end sticky bottom-0 z-10"
    >
      <Input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type a secure message..."
        className="flex-1 bg-white/5 border-white/10"
        disabled={disabled || isSending}
        autoComplete="off"
      />
      <Button 
        type="submit" 
        size="icon" 
        className="rounded-xl h-11 w-11 shadow-blue-500/20 bg-blue-600 hover:bg-blue-500 transition-all shrink-0"
        disabled={disabled || !text.trim() || isSending}
      >
        <SendHorizontal className={`w-5 h-5 ${isSending ? 'animate-pulse' : ''}`} />
      </Button>
    </form>
  )
}
