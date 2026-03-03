export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string | null
          display_name: string | null
          avatar_url: string | null
          status: string | null
          bio: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id: string
          username?: string | null
          display_name?: string | null
          avatar_url?: string | null
          status?: string | null
          bio?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          username?: string | null
          display_name?: string | null
          avatar_url?: string | null
          status?: string | null
          bio?: string | null
          updated_at?: string | null
        }
      }
      conversations: {
        Row: {
          id: string
          type: string
          name: string | null
          description: string | null
          avatar_url: string | null
          created_by: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          type: string
          name?: string | null
          description?: string | null
          avatar_url?: string | null
          created_by?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          type?: string
          name?: string | null
          description?: string | null
          avatar_url?: string | null
          created_by?: string | null
          updated_at?: string | null
        }
      }
      conversation_members: {
        Row: {
          id: string
          conversation_id: string
          user_id: string
          role: string
          joined_at: string | null
        }
        Insert: {
          id?: string
          conversation_id: string
          user_id: string
          role?: string
          joined_at?: string | null
        }
        Update: {
          role?: string
        }
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          sender_id: string | null
          content: string | null
          image_url: string | null
          type: string
          is_favorited: boolean
          reply_to: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          conversation_id: string
          sender_id?: string | null
          content?: string | null
          image_url?: string | null
          type?: string
          is_favorited?: boolean
          reply_to?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          content?: string | null
          image_url?: string | null
          type?: string
          is_favorited?: boolean
          updated_at?: string | null
        }
      }
      reactions: {
        Row: {
          id: string
          message_id: string
          user_id: string
          emoji: string
          created_at: string | null
        }
        Insert: {
          id?: string
          message_id: string
          user_id: string
          emoji: string
          created_at?: string | null
        }
        Update: {
          emoji?: string
        }
      }
      favorites: {
        Row: {
          id: string
          user_id: string
          message_id: string
          created_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          message_id: string
          created_at?: string | null
        }
        Update: {
          created_at?: string | null
        }
      }
    }
  }
}

export type Profile             = Database['public']['Tables']['profiles']['Row']
export type ProfileInsert       = Database['public']['Tables']['profiles']['Insert']
export type ProfileUpdate       = Database['public']['Tables']['profiles']['Update']
export type Conversation        = Database['public']['Tables']['conversations']['Row']
export type ConversationInsert  = Database['public']['Tables']['conversations']['Insert']
export type ConversationUpdate  = Database['public']['Tables']['conversations']['Update']
export type ConversationMember       = Database['public']['Tables']['conversation_members']['Row']
export type ConversationMemberInsert = Database['public']['Tables']['conversation_members']['Insert']
export type Message       = Database['public']['Tables']['messages']['Row']
export type MessageInsert = Database['public']['Tables']['messages']['Insert']
export type MessageUpdate = Database['public']['Tables']['messages']['Update']
export type Reaction       = Database['public']['Tables']['reactions']['Row']
export type ReactionInsert = Database['public']['Tables']['reactions']['Insert']
export type Favorite       = Database['public']['Tables']['favorites']['Row']
export type FavoriteInsert = Database['public']['Tables']['favorites']['Insert']
