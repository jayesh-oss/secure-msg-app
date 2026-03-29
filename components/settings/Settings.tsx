'use client'

import { useState } from 'react'
import { Download, AlertTriangle, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import { exportPrivateKeyAsJwk, loadPrivateKey } from '@/lib/crypto'
import { Input } from '@/components/ui/Input'

export default function Settings() {
  const { user } = useAuthStore()
  const [passphrase, setPassphrase] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleExportKeys = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      // Un-wrap the private key using the passphrase
      const privateKey = await loadPrivateKey(user.id, passphrase)
      
      // Export to JWK
      const jwk = await exportPrivateKeyAsJwk(privateKey)
      
      // Generate a downloadable file
      const blob = new Blob([JSON.stringify(jwk, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      
      const a = document.createElement('a')
      a.href = url
      a.download = `securemsg_private_key_${user.id}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      setSuccess('Your private key has been successfully exported.')
      setPassphrase('')
    } catch (err) {
      setError('Invalid passphrase or key not found. Ensure you are on the device where you generated the keys.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-8 relative z-10 w-full h-full text-white bg-black/20">
      <div className="max-w-3xl mx-auto space-y-12 animate-fade-in">
        
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Security Settings</h1>
          <p className="text-gray-400">Manage your Zero-Knowledge encryption keys and session settings.</p>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-white/10 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[80px] pointer-events-none" />
          
          <div className="flex items-center gap-4 mb-6 relative z-10">
            <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center border border-emerald-500/20">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Account Status</h3>
              <p className="text-sm text-gray-400">Connected to E2EE Network</p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4 text-sm relative z-10">
            <div className="bg-black/20 p-4 rounded-xl border border-white/5">
              <span className="text-gray-500 block mb-1">User ID:</span>
              <span className="font-mono text-xs break-all">{user?.id || 'Unknown'}</span>
            </div>
            <div className="bg-black/20 p-4 rounded-xl border border-white/5">
              <span className="text-gray-500 block mb-1">Email:</span>
              <span className="text-white break-all">{user?.email || 'Unknown'}</span>
            </div>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-white/10 shadow-2xl relative z-10">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h3 className="text-lg font-semibold text-white mb-1">Export Private Key</h3>
              <p className="text-sm text-gray-400 leading-relaxed max-w-xl">
                Because your keys are exclusively stored on this device in IndexedDB, you will lose access to your chat history if you switch browsers without migrating your keys. 
                Keep this file completely secure. Do not share it.
              </p>
            </div>
            <AlertTriangle className="w-8 h-8 text-yellow-500 shrink-0 opacity-80" />
          </div>

          <form onSubmit={handleExportKeys} className="space-y-4 max-w-md">
            {error && <p className="text-sm text-red-400 bg-red-400/10 p-3 rounded-xl border border-red-400/20">{error}</p>}
            {success && <p className="text-sm text-emerald-400 bg-emerald-400/10 p-3 rounded-xl border border-emerald-400/20">{success}</p>}
            
            <Input 
              type="password"
              placeholder="Your Key Passphrase"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              disabled={loading}
              required
            />
            
            <Button 
              type="submit" 
              variant="outline" 
              className="w-full bg-white/5 hover:bg-white/10 border-white/10"
              disabled={loading || !passphrase}
            >
              <Download className="w-4 h-4 mr-2" />
              {loading ? 'Decrypting...' : 'Export Key (.json)'}
            </Button>
          </form>
        </div>

      </div>
    </div>
  )
}
