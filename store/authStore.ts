import { create } from 'zustand'
import { User, Session } from '@supabase/supabase-js'

interface AuthState {
  user: User | null
  session: Session | null
  privateKeyLoaded: boolean
  setUser: (user: User | null, session: Session | null) => void
  setPrivateKeyLoaded: (loaded: boolean) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  privateKeyLoaded: false,
  setUser: (user, session) => set({ user, session }),
  setPrivateKeyLoaded: (loaded) => set({ privateKeyLoaded: loaded }),
  logout: () => set({ user: null, session: null, privateKeyLoaded: false }),
}))
