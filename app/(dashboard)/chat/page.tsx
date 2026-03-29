import { ShieldCheck } from 'lucide-react'

export const metadata = {
  title: 'Dashboard | SecureMsg',
}

export default function ChatEmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 bg-black/20 animate-fade-in relative z-10 w-full h-full">
      <div className="w-20 h-20 bg-blue-500/10 rounded-3xl flex items-center justify-center mb-6 shadow-2xl shadow-blue-500/20 border border-blue-500/20">
        <ShieldCheck className="w-10 h-10 text-blue-400" />
      </div>
      <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Zero-Knowledge Hub</h2>
      <p className="text-gray-400 text-center max-w-sm leading-relaxed text-sm">
        Select a conversation from the sidebar to start a secure chat. 
        All messages are encrypted locally using AES-256-GCM.
      </p>
    </div>
  )
}
