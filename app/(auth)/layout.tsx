export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-[100px] animate-pulse-ring pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/20 rounded-full blur-[100px] animate-pulse-ring pointer-events-none" style={{ animationDelay: '1s' }} />
      
      <div className="w-full max-w-md z-10 animate-slide-up">
        <div className="glass-panel p-8 rounded-2xl shadow-2xl border border-white/10">
          {children}
        </div>
      </div>
    </div>
  )
}
