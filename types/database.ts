export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          display_name: string | null
          public_key: string
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          display_name?: string | null
          public_key: string
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string
          display_name?: string | null
          public_key?: string
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      conversations: {
        Row: {
          id: string
          participant_a: string
          participant_b: string
          created_at: string
          last_message_at: string
        }
        Insert: {
          id?: string
          participant_a: string
          participant_b: string
          created_at?: string
          last_message_at?: string
        }
        Update: {
          id?: string
          participant_a?: string
          participant_b?: string
          created_at?: string
          last_message_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          sender_id: string
          ciphertext: string
          iv: string
          salt: string
          sender_public_key: string
          created_at: string
          expires_at: string | null
          is_read: boolean
        }
        Insert: {
          id?: string
          conversation_id: string
          sender_id: string
          ciphertext: string
          iv: string
          salt: string
          sender_public_key: string
          created_at?: string
          expires_at?: string | null
          is_read?: boolean
        }
        Update: {
          id?: string
          conversation_id?: string
          sender_id?: string
          ciphertext?: string
          iv?: string
          salt?: string
          sender_public_key?: string
          created_at?: string
          expires_at?: string | null
          is_read?: boolean
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
