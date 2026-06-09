'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Shield, KeyRound, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { createClient } from '@/lib/supabase/client'
import { generateKeyPair, storeKeyPair, exportPublicKeyAsJwk } from '@/lib/crypto'

export default function RegisterForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    passphrase: ''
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
      
      const cleanUsername = formData.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '')
      if (cleanUsername.length < 3) {
        setError("Username must be at least 3 valid letters or numbers.")
        setLoading(false)
        return
      }

      // CRITICAL: Clear any leftover Next.js local ghost sessions from deleted tables
      await supabase.auth.signOut()

      // 1. Generate E2EE Keys locally
      const keyPair = await generateKeyPair()
      
      // 2. Register user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            username: cleanUsername // saves to raw_user_meta_data
          }
        }
      })

      if (authError) throw authError
      if (!authData.user) throw new Error("Registration failed to return user")

      const userId = authData.user.id

      // 3. Encrypt and store private key locally
      await storeKeyPair(userId, formData.passphrase, keyPair)
      
      // 4. Export public key and save to profiles
      const publicKeyJwk = await exportPublicKeyAsJwk(keyPair.publicKey)
      
      // Wait for session to be established before inserting profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: userId,
          username: cleanUsername,
          public_key: JSON.stringify(publicKeyJwk)
        } as any)

      if (profileError) {
        throw new Error("CRITICAL: Failed to publish encrypted profile. " + profileError.message)
      }

      router.push('/chat')
      router.refresh()
    } catch (err: any) {
      console.error(err)
      setError(err.message || "An error occurred during registration.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center text-center space-y-2">
        <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center mb-2">
          <Shield className="w-6 h-6 text-blue-400" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Create secure keys</h2>
        <p className="text-sm text-gray-400">Your privacy starts here</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/50 rounded-lg text-red-500 text-sm animate-fade-in">
            {error}
          </div>
        )}
        
        <Input 
          label="Username" 
          name="username" 
          placeholder="username" 
          required 
          disabled={loading}
          value={formData.username}
          onChange={handleChange}
        />
        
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
          min={6}
          disabled={loading}
          value={formData.password}
          onChange={handleChange}
        />
        
        <div className="space-y-2">
          <Input 
            label="Key Passphrase" 
            name="passphrase" 
            type="password" 
            placeholder="Super secret phrase to encrypt your local keys" 
            required 
            disabled={loading}
            value={formData.passphrase}
            onChange={handleChange}
          />
          <p className="text-xs text-blue-300 ml-1 flex items-center gap-1">
            <KeyRound className="w-3 h-3" /> Don't lose this! We cannot crack it.
          </p>
        </div>

        <Button type="submit" className="w-full mt-6" disabled={loading}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Generate & Register"}
        </Button>
      </form>
      
      <p className="text-center text-sm text-gray-400 mt-4">
        Already have keys? <Link href="/login" className="text-blue-400 hover:text-blue-300 hover:underline transition-colors">Log in</Link>
      </p>
    </div>
  )
}
