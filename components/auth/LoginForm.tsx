'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Lock, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { createClient } from '@/lib/supabase/client'

export default function LoginForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const supabase = createClient()
      
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      })

      if (authError) throw authError

      router.push('/chat')
      router.refresh()
    } catch (err: any) {
      console.error(err)
      setError(err.message || "An error occurred during login.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center text-center space-y-2">
        <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mb-2">
          <Lock className="w-6 h-6 text-emerald-400" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Unlock session</h2>
        <p className="text-sm text-gray-400">Welcome back</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/50 rounded-lg text-red-500 text-sm animate-fade-in">
            {error}
          </div>
        )}
        
        <Input 
          label="Email" 
          name="email" 
          type="email" 
          placeholder="you@example.com" 
          required 
          disabled={loading}
          value={formData.email}
          onChange={handleChange}
        />
        
        <Input 
          label="Account Password" 
          name="password" 
          type="password" 
          placeholder="••••••••" 
          required 
          disabled={loading}
          value={formData.password}
          onChange={handleChange}
        />

        <Button type="submit" variant="default" className="w-full mt-6 bg-emerald-600 hover:bg-emerald-700 shadow-emerald-900/20" disabled={loading}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Access Dashboard"}
        </Button>
      </form>
      
      <p className="text-center text-sm text-gray-400 mt-4">
        Need new keys? <Link href="/register" className="text-emerald-400 hover:text-emerald-300 hover:underline transition-colors">Register</Link>
      </p>
    </div>
  )
}
