import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/chat/Sidebar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden relative">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[120px] mix-blend-screen pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-emerald-500/10 rounded-full blur-[120px] mix-blend-screen pointer-events-none" />
      
      {/* Sidebar for conversations */}
      <Sidebar userId={user.id} />
      
      {/* Chat canvas */}
      <main className="flex-1 flex flex-col relative z-10 border-l border-white/5 glass-panel rounded-l-3xl overflow-hidden shadow-2xl">
        {children}
      </main>
    </div>
  )
}
