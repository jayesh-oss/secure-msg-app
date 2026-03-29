'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { User, MessageSquarePlus, Search, LogOut, Settings } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/authStore'
import { useChatStore, Conversation } from '@/store/chatStore'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import NewConversationModal from './NewConversationModal'

export default function Sidebar({ userId }: { userId: string }) {
  const { id: activeId } = useParams()
  const { conversations, setConversations } = useChatStore()
  const { logout } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    const fetchConversations = async () => {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          id,
          participant_a,
          participant_b,
          last_message_at,
          profile_a:profiles!conversations_participant_a_fkey(username, id),
          profile_b:profiles!conversations_participant_b_fkey(username, id)
        `)

      if (!error && data) {
        // Map data to local store format
        const formatted = data.map((conv: any) => {
          // Identify the OTHER participant
          const isA = conv.participant_a === userId
          const otherId = isA ? conv.participant_b : conv.participant_a
          const otherProfile = isA ? conv.profile_b : conv.profile_a
          return {
            id: conv.id,
            participant_b: otherId,
            username: otherProfile?.username || 'Unknown',
            last_message_at: conv.last_message_at
          }
        })
        setConversations(formatted)
      }
      setLoading(false)
    }

    fetchConversations()
  }, [userId, setConversations])

  return (
    <div className="w-80 h-full flex flex-col bg-background/50 backdrop-blur-md border-r border-white/10 z-20">
      <div className="p-4 border-b border-white/5 flex items-center justify-between">
        <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
          SecureChats
        </h2>
        <Button variant="ghost" size="icon" onClick={async () => {
          const supabase = createClient()
          await supabase.auth.signOut()
          logout()
          window.location.href = '/login'
        }}>
          <LogOut className="w-4 h-4 text-gray-400" />
        </Button>
      </div>

      <div className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <Input placeholder="Search messages..." className="pl-9 h-10 text-sm" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        {loading ? (
          <div className="p-4 text-center text-sm text-gray-500">Loading...</div>
        ) : conversations.length === 0 ? (
          <div className="p-4 text-center text-sm text-gray-500">No conversations yet.</div>
        ) : (
          conversations.map((conv) => (
            <div 
              key={conv.id} 
              onClick={() => { window.location.href = `/chat/${conv.id}` }} 
              className="cursor-pointer"
            >
              <div 
                className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                  activeId === conv.id ? 'bg-blue-600/20 shadow-inner border border-blue-500/20' : 'hover:bg-white/5'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white shrink-0 shadow-lg">
                  {conv.username.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className="font-medium text-white text-sm truncate">{conv.username}</div>
                  <div className="text-xs text-gray-400 truncate opacity-80">
                    Encrypted session
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-4 m-4 border border-blue-500/20 bg-blue-500/10 rounded-2xl">
        <Button 
          onClick={() => setShowModal(true)}
          className="w-full flex gap-2 rounded-xl bg-blue-600/80 hover:bg-blue-600"
        >
          <MessageSquarePlus className="w-4 h-4" />
          New Secure Chat
        </Button>
      </div>

      <div className="px-4 pb-4 mt-auto">
        <Link href="/settings" className="flex items-center w-full px-4 py-3 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
          <Settings className="w-4 h-4 mr-3" />
          <span className="text-sm font-medium">Encryption Settings</span>
        </Link>
      </div>

      {showModal && <NewConversationModal onClose={() => setShowModal(false)} />}
    </div>
  )
}
