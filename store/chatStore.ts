import { create } from 'zustand'

export type Conversation = {
  id: string
  participant_b: string // other user's ID
  username: string
  last_message_at: string
}

export type Message = {
  id: string
  conversation_id: string
  sender_id: string
  plaintext: string // We only store plaintext in memory, not ciphertext
  created_at: string
}

interface ChatState {
  conversations: Conversation[]
  activeConversation: Conversation | null
  messages: Record<string, Message[]> // keyed by conversation_id
  
  setConversations: (conversations: Conversation[]) => void
  setActiveConversation: (conversation: Conversation | null) => void
  addMessage: (conversationId: string, message: Message) => void
  setMessages: (conversationId: string, messages: Message[]) => void
}

export const useChatStore = create<ChatState>((set) => ({
  conversations: [],
  activeConversation: null,
  messages: {},
  
  setConversations: (conversations) => set({ conversations }),
  setActiveConversation: (activeConversation) => set({ activeConversation }),
  
  addMessage: (conversationId, message) => set((state) => {
    const existing = state.messages[conversationId] || []
    // Prevent duplicates
    if (existing.some(m => m.id === message.id)) return state

    const newMessages = [...existing, message].sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
    
    return {
      messages: {
        ...state.messages,
        [conversationId]: newMessages
      }
    }
  }),
  
  setMessages: (conversationId, messages) => set((state) => ({
    messages: {
      ...state.messages,
      [conversationId]: messages.sort((a, b) => 
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )
    }
  })),
}))
