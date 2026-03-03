'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Database, Profile, Message } from '@/lib/database.types'
import Avatar from './Avatar'
import MessageBubble from './MessageBubble'

type MessageInsert      = Database['public']['Tables']['messages']['Insert']
type ConversationUpdate = Database['public']['Tables']['conversations']['Update']
type ReactionInsert     = Database['public']['Tables']['reactions']['Insert']
type FavoriteInsert     = Database['public']['Tables']['favorites']['Insert']
type Conversation       = Database['public']['Tables']['conversations']['Row']

interface RichMessage extends Message {
  sender?: Profile
  reactions?: { emoji: string; count: number; userReacted: boolean }[]
  isFavorited?: boolean
}
interface RichConv extends Conversation { otherUser?: Profile }

const EMOJIS = ['😀','😂','❤️','🔥','👍','🎉','😎','🤔','💯','🚀','✨','🎵','😭','🙏','💀']

export default function ChatWindow({ conversationId, currentUser }: { conversationId: string; currentUser: Profile }) {
  const [messages, setMessages] = useState<RichMessage[]>([])
  const [conversation, setConversation] = useState<RichConv | null>(null)
  const [text, setText] = useState('')
  const [uploading, setUploading] = useState(false)
  const [showEmoji, setShowEmoji] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const loadMessages = useCallback(async () => {
    const { data: msgs } = await supabase.from('messages').select('*')
      .eq('conversation_id', conversationId).order('created_at', { ascending: true }).limit(100)
    if (!msgs) return
    const { data: favs } = await supabase.from('favorites').select('message_id').eq('user_id', currentUser.id)
    const favSet = new Set(favs?.map(f => f.message_id) ?? [])

    const rich: RichMessage[] = await Promise.all(msgs.map(async (msg) => {
      const { data: sender } = await supabase.from('profiles').select('*').eq('id', msg.sender_id ?? '').maybeSingle()
      const { data: rxns } = await supabase.from('reactions').select('emoji,user_id').eq('message_id', msg.id)
      const rmap: Record<string, { count: number; userReacted: boolean }> = {}
      rxns?.forEach(r => {
        if (!rmap[r.emoji]) rmap[r.emoji] = { count: 0, userReacted: false }
        rmap[r.emoji].count++
        if (r.user_id === currentUser.id) rmap[r.emoji].userReacted = true
      })
      return {
        ...msg,
        sender: sender ?? undefined,
        reactions: Object.entries(rmap).map(([emoji, d]) => ({ emoji, ...d })),
        isFavorited: favSet.has(msg.id),
      }
    }))
    setMessages(rich)
  }, [conversationId, currentUser.id])

  useEffect(() => {
    async function loadConv() {
      const { data: conv } = await supabase.from('conversations').select('*').eq('id', conversationId).maybeSingle()
      if (!conv) return
      if (conv.type === 'direct') {
        const { data: om } = await supabase.from('conversation_members').select('user_id')
          .eq('conversation_id', conversationId).neq('user_id', currentUser.id).maybeSingle()
        if (om) {
          const { data: p } = await supabase.from('profiles').select('*').eq('id', om.user_id).maybeSingle()
          setConversation({ ...conv, otherUser: p ?? undefined })
          return
        }
      }
      setConversation(conv)
    }
    loadConv()
    loadMessages()
    const ch = supabase.channel(`chat:${conversationId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        async (payload) => {
          const msg = payload.new as Message
          const { data: sender } = await supabase.from('profiles').select('*').eq('id', msg.sender_id ?? '').maybeSingle()
          setMessages(prev => [...prev, { ...msg, sender: sender ?? undefined, reactions: [], isFavorited: false }])
        })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions' }, loadMessages)
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [conversationId, currentUser.id, loadMessages])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  async function sendMessage() {
    if (!text.trim()) return
    const ins: MessageInsert = { conversation_id: conversationId, sender_id: currentUser.id, content: text.trim(), type: 'text' }
    await supabase.from('messages').insert(ins)
    const upd: ConversationUpdate = { updated_at: new Date().toISOString() }
    await supabase.from('conversations').update(upd).eq('id', conversationId)
    setText('')
  }

  async function sendImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const path = `${currentUser.id}/${Date.now()}.${file.name.split('.').pop()}`
    const { error } = await supabase.storage.from('chat-images').upload(path, file)
    if (!error) {
      const { data: { publicUrl } } = supabase.storage.from('chat-images').getPublicUrl(path)
      const ins: MessageInsert = { conversation_id: conversationId, sender_id: currentUser.id, image_url: publicUrl, type: 'image' }
      await supabase.from('messages').insert(ins)
      const upd: ConversationUpdate = { updated_at: new Date().toISOString() }
      await supabase.from('conversations').update(upd).eq('id', conversationId)
    }
    setUploading(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function handleReact(messageId: string, emoji: string) {
    const msg = messages.find(m => m.id === messageId)
    const already = msg?.reactions?.find(r => r.emoji === emoji && r.userReacted)
    if (already) {
      await supabase.from('reactions').delete().eq('message_id', messageId).eq('user_id', currentUser.id).eq('emoji', emoji)
    } else {
      const ins: ReactionInsert = { message_id: messageId, user_id: currentUser.id, emoji }
      await supabase.from('reactions').insert(ins)
    }
    loadMessages()
  }

  async function handleFavorite(messageId: string, isFav: boolean) {
    if (isFav) {
      await supabase.from('favorites').delete().eq('message_id', messageId).eq('user_id', currentUser.id)
    } else {
      const ins: FavoriteInsert = { user_id: currentUser.id, message_id: messageId }
      await supabase.from('favorites').insert(ins)
    }
    loadMessages()
  }

  const convName = conversation?.type === 'direct'
    ? (conversation.otherUser?.display_name ?? 'Unknown')
    : (conversation?.name ?? 'Channel')
  const convAvatar = conversation?.type === 'direct' ? conversation.otherUser?.avatar_url : conversation?.avatar_url

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-6 py-4 glass flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        {convName && <Avatar src={convAvatar} name={convName} size="md" online={conversation?.type === 'direct'} />}
        <div>
          <h2 className="font-semibold text-white">{convName}</h2>
          <p className="text-xs text-white/40">
            {conversation?.type === 'channel' ? '📢 Channel' : conversation?.otherUser ? `@${conversation.otherUser.username}` : ''}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
              style={{ background: 'rgba(255,45,120,0.12)', border: '1px solid rgba(255,45,120,0.2)' }}>
              {conversation?.type === 'channel' ? '📢' : '💬'}
            </div>
            <p className="text-white/40 text-sm">No messages yet — say hello!</p>
          </div>
        )}
        {messages.map(msg => (
          <MessageBubble key={msg.id} message={msg} isOwn={msg.sender_id === currentUser.id}
            onReact={handleReact} onFavorite={handleFavorite} />
        ))}
        <div ref={endRef} />
      </div>

      <div className="px-4 py-4 glass flex-shrink-0" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
        {showEmoji && (
          <div className="mb-2 flex flex-wrap gap-2 p-3 glass-card animate-fade-in" style={{ border: '1px solid rgba(255,255,255,0.07)' }}>
            {EMOJIS.map(em => (
              <button key={em} onClick={() => { setText(t => t + em); setShowEmoji(false) }}
                className="text-xl hover:scale-125 transition-transform">{em}</button>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <button onClick={() => setShowEmoji(v => !v)}
            className="w-10 h-10 glass-card flex items-center justify-center text-lg hover:bg-white/10 transition-colors flex-shrink-0"
            style={{ border: '1px solid rgba(255,255,255,0.07)' }}>😊</button>
          <button onClick={() => fileRef.current?.click()} disabled={uploading}
            className="w-10 h-10 glass-card flex items-center justify-center hover:bg-white/10 transition-colors flex-shrink-0 disabled:opacity-50"
            style={{ border: '1px solid rgba(255,255,255,0.07)' }}>
            {uploading ? (
              <svg className="animate-spin h-4 w-4 text-white/60" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            ) : (
              <svg className="w-5 h-5 text-white/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
            )}
          </button>
          <input ref={fileRef} type="file" accept="image/*" onChange={sendImage} className="hidden" />
          <textarea value={text} onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
            placeholder="Message…" rows={1}
            className="glass-input flex-1 px-4 py-2.5 text-sm resize-none min-h-[42px] max-h-32" />
          <button onClick={sendMessage} disabled={!text.trim()}
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-opacity disabled:opacity-30"
            style={{ background: 'linear-gradient(135deg,#ff2d78,#bf00ff)' }}>
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
