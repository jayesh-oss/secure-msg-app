'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, X, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { createConversation } from '@/app/actions/chat'

export default function NewConversationModal({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim()) return

    setLoading(true)
    setError('')

    try {
      const res = await createConversation(username.trim())
      if (res.error) {
        setError(res.error)
      } else if (res.id) {
        onClose()
        window.location.href = `/chat/${res.id}`
      }
    } catch (err: any) {
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in px-4">
      <div className="bg-background glass-panel p-6 rounded-2xl w-full max-w-sm border border-white/10 shadow-2xl relative animate-slide-up">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        
        <h3 className="text-xl font-semibold text-white mb-2">New Secure Chat</h3>
        <p className="text-sm text-gray-400 mb-6">Enter the exact username of the person you want to securely message.</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/50 rounded-lg text-red-500 text-sm">
              {error}
            </div>
          )}
          
          <Input 
            placeholder="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
            autoFocus
          />
          
          <Button type="submit" className="w-full h-11 bg-blue-600 hover:bg-blue-500" disabled={loading || !username.trim()}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
              <>
                <Plus className="w-4 h-4 mr-2" /> Start Encrypted Session
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}
