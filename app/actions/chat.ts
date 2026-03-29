'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createConversation(username: string) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Sanitize and normalize username
  const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '')
  if (!cleanUsername) return { error: 'Invalid username format' }

  // Find user by username
  const { data: recipient, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .ilike('username', cleanUsername)
    .single() as any

  if (profileError || !recipient) {
    return { error: 'User not found' }
  }

  if (recipient.id === user.id) {
    return { error: 'You cannot start a conversation with yourself' }
  }

  // Check if conversation already exists (either A=me,B=them OR A=them,B=me)
  const { data: existing } = await supabase
    .from('conversations')
    .select('id')
    .or(`participant_a.eq.${user.id},participant_a.eq.${recipient.id}`)
    .or(`participant_b.eq.${recipient.id},participant_b.eq.${user.id}`)
    .single() as any

  if (existing) {
    return { id: existing.id }
  }

  // Create new conversation
  const { data: newConv, error: convError } = await supabase
    .from('conversations')
    .insert({
      participant_a: user.id,
      participant_b: recipient.id
    } as any)
    .select()
    .single() as any

  if (convError || !newConv) {
    return { error: 'Failed to create conversation' }
  }

  revalidatePath('/chat')
  return { id: newConv.id }
}
