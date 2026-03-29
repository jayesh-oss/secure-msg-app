import Link from "next/link"
import { Shield, Lock, Zap } from "lucide-react"

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 overflow-hidden relative">
      {/* Decorative Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-[100px] animate-pulse-ring pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/20 rounded-full blur-[100px] animate-pulse-ring pointer-events-none" style={{ animationDelay: '1s' }} />

      <main className="z-10 flex flex-col items-center max-w-3xl text-center space-y-12 animate-slide-up">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel text-blue-400 text-sm font-medium mb-4">
            <Shield className="w-4 h-4" />
            <span>Zero-Knowledge Architecture</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white mb-6 leading-tight">
            Messaging, <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
               Secured by Math.
            </span>
          </h1>
          
          <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Communicate with absolute privacy. End-to-end encryption using native Web Cryptography. 
            We can't read your messages, and neither can anyone else.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto mt-8">
          <Link href="/register" className="w-full sm:w-auto">
            <button className="w-full sm:w-auto h-12 px-8 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium transition-all shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:-translate-y-0.5">
              Create secure keys
            </button>
          </Link>
          <Link href="/login" className="w-full sm:w-auto">
            <button className="w-full sm:w-auto h-12 px-8 rounded-xl glass-panel text-white font-medium hover:bg-white/10 transition-all hover:-translate-y-0.5">
              Login to existing keys
            </button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-20 text-left pt-12 border-t border-white/5">
          <div className="glass-panel p-6 rounded-2xl">
            <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center mb-4">
              <Lock className="w-6 h-6 text-blue-400" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Real E2E Encryption</h3>
            <p className="text-gray-400 text-sm leading-relaxed">ECDH P-256 for key exchange and AES-256-GCM for messages. Only the intended recipient can decrypt.</p>
          </div>
          <div className="glass-panel p-6 rounded-2xl">
            <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center mb-4">
              <Shield className="w-6 h-6 text-emerald-400" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Zero-Knowledge</h3>
            <p className="text-gray-400 text-sm leading-relaxed">Your private key never leaves your device. The server only routes mathematically scrambled bytes.</p>
          </div>
          <div className="glass-panel p-6 rounded-2xl">
            <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center mb-4">
              <Zap className="w-6 h-6 text-purple-400" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Real-time Sync</h3>
            <p className="text-gray-400 text-sm leading-relaxed">Instant delivery and typing indicators powered by Supabase Realtime without writing plaintext to DB.</p>
          </div>
        </div>
      </main>
    </div>
  )
}
