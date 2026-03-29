// Note: In Next.js App Router, page.tsx inside [id] gets params as a promise or direct depending on definition
import { createClient } from '@/lib/supabase/server'
import ChatContainer from '@/components/chat/ChatContainer'
import { Shield } from 'lucide-react'

// Page to fetch the specific conversation and determine recipient
export default async function ConversationPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  // Fetch the conversation safely
  const { data: conv } = await supabase
    .from('conversations')
    .select('*')
    .eq('id', params.id)
    .single() as any

  if (!conv) {
    return <div className="p-8 text-center text-white">Conversation not found.</div>
  }

  // Determine recipient
  const recipientId = conv.participant_a === user.id ? conv.participant_b : conv.participant_a

  return (
    <>
      <div className="h-16 border-b border-white/5 backdrop-blur-md flex items-center px-6 shrink-0 relative z-20 sticky top-0 bg-background/50">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-emerald-400" />
          <h2 className="font-semibold text-white tracking-wide">Encrypted Session</h2>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] uppercase font-bold tracking-widest ml-2">Secure</span>
        </div>
      </div>
      
      <ChatContainer conversationId={params.id} recipientId={recipientId} currentUserId={user.id} />
    </>
  )
}
