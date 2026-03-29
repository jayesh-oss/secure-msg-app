'use client'

import { format } from 'date-fns'

interface MessageBubbleProps {
  text: string
  isOwn: boolean
  timestamp: string
}

export default function MessageBubble({ text, isOwn, timestamp }: MessageBubbleProps) {
  return (
    <div className={`flex w-full ${isOwn ? 'justify-end' : 'justify-start'} animate-slide-up`}>
      <div 
        className={`
          max-w-[75%] px-4 py-2.5 rounded-2xl relative group
          ${isOwn 
            ? 'bg-blue-600 text-white rounded-tr-sm shadow-md shadow-blue-900/20' 
            : 'bg-white/10 backdrop-blur-md text-white border border-white/5 rounded-tl-sm shadow-xl'
          }
        `}
      >
        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
          {text}
        </p>
        
        <div 
          className={`
            text-[10px] mt-1 flex items-center gap-1 opacity-60
            ${isOwn ? 'justify-end text-blue-100' : 'justify-start text-gray-300'}
          `}
        >
          {format(new Date(timestamp), 'HH:mm')}
        </div>
      </div>
    </div>
  )
}
