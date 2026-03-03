'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import type { Database, Profile, Conversation } from '@/lib/database.types'
import Avatar from './Avatar'
import { formatMessageTime } from '@/lib/utils'

type ConversationInsert  = Database['public']['Tables']['conversations']['Insert']
type MemberInsert        = Database['public']['Tables']['conversation_members']['Insert']

interface ConvMeta extends Conversation {
  lastMessage?: string
  lastMessageAt?: string
  otherUser?: Profile
}

interface Props {
  currentUser: Profile
  selectedId?: string
  onSelect: (id: string) => void
  onFavoritesClick: () => void
}

export default function Sidebar({ currentUser, selectedId, onSelect, onFavoritesClick }: Props) {
  const router = useRouter()
  const [conversations, setConversations] = useState<ConvMeta[]>([])
  const [search, setSearch] = useState('')
  const [results, setResults] = useState<Profile[]>([])
  const [tab, setTab] = useState<'chats' | 'channels'>('chats')

  const loadConversations = useCallback(async () => {
    const { data: memberships } = await supabase
      .from('conversation_members').select('conversation_id').eq('user_id', currentUser.id)
    if (!memberships?.length) return
    const ids = memberships.map(m => m.conversation_id)
    const { data: convs } = await supabase
      .from('conversations').select('*').in('id', ids).order('updated_at', { ascending: false })
    if (!convs) return

    const enriched: ConvMeta[] = await Promise.all(convs.map(async (conv) => {
      const { data: msg } = await supabase.from('messages').select('content,created_at,type')
        .eq('conversation_id', conv.id).order('created_at', { ascending: false }).limit(1).maybeSingle()
      let otherUser: Profile | undefined
      if (conv.type === 'direct') {
        const { data: om } = await supabase.from('conversation_members').select('user_id')
          .eq('conversation_id', conv.id).neq('user_id', currentUser.id).maybeSingle()
        if (om) {
          const { data: p } = await supabase.from('profiles').select('*').eq('id', om.user_id).maybeSingle()
          otherUser = p ?? undefined
        }
      }
      return {
        ...conv,
        lastMessage: msg?.type === 'image' ? '📷 Image' : (msg?.content ?? ''),
        lastMessageAt: msg?.created_at ?? undefined,
        otherUser,
      }
    }))
    setConversations(enriched)
  }, [currentUser.id])

  useEffect(() => {
    loadConversations()
    const ch = supabase.channel('sidebar')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, loadConversations)
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [loadConversations])

  async function handleSearch(q: string) {
    setSearch(q)
    if (q.length < 2) { setResults([]); return }
    const { data } = await supabase.from('profiles').select('*').ilike('username', `%${q}%`).neq('id', currentUser.id).limit(10)
    setResults(data ?? [])
  }

  async function openDM(user: Profile) {
    const { data: myM } = await supabase.from('conversation_members').select('conversation_id').eq('user_id', currentUser.id)
    if (myM?.length) {
      const myIds = myM.map(m => m.conversation_id)
      const { data: theirM } = await supabase.from('conversation_members').select('conversation_id').eq('user_id', user.id).in('conversation_id', myIds)
      for (const m of theirM ?? []) {
        const { data: conv } = await supabase.from('conversations').select('*').eq('id', m.conversation_id).eq('type', 'direct').maybeSingle()
        if (conv) { setSearch(''); setResults([]); onSelect(conv.id); router.push(`/chat?id=${conv.id}`); return }
      }
    }
    const ins: ConversationInsert = { type: 'direct', created_by: currentUser.id }
    const { data: conv } = await supabase.from('conversations').insert(ins).select().single()
    if (conv) {
      const members: MemberInsert[] = [
        { conversation_id: conv.id, user_id: currentUser.id, role: 'admin' },
        { conversation_id: conv.id, user_id: user.id, role: 'member' },
      ]
      await supabase.from('conversation_members').insert(members)
      setSearch(''); setResults([])
      loadConversations()
      onSelect(conv.id)
      router.push(`/chat?id=${conv.id}`)
    }
  }

  async function createChannel() {
    const name = prompt('Channel name:')
    if (!name?.trim()) return
    const ins: ConversationInsert = { type: 'channel', name: name.trim(), created_by: currentUser.id }
    const { data: conv } = await supabase.from('conversations').insert(ins).select().single()
    if (conv) {
      const member: MemberInsert = { conversation_id: conv.id, user_id: currentUser.id, role: 'admin' }
      await supabase.from('conversation_members').insert(member)
      loadConversations()
      onSelect(conv.id)
      router.push(`/chat?id=${conv.id}`)
    }
  }

  const getName = (c: ConvMeta) => c.type === 'direct' ? (c.otherUser?.display_name ?? 'Unknown') : (c.name ?? 'Unnamed')
  const getAvatar = (c: ConvMeta) => c.type === 'direct' ? c.otherUser?.avatar_url : c.avatar_url
  const filtered = conversations.filter(c => tab === 'chats' ? c.type !== 'channel' : c.type === 'channel')

  return (
    <div className="flex flex-col h-full glass border-r w-72 flex-shrink-0 relative" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
      <div className="p-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="flex items-center justify-between mb-3">
          <span className="text-lg font-bold"
            style={{ background: 'linear-gradient(135deg,#ff2d78,#bf00ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            ⚡ DANGER
          </span>
          <div className="flex gap-1.5">
            <button onClick={() => router.push('/settings')}
              className="w-8 h-8 glass-card flex items-center justify-center text-white/50 hover:text-white transition-colors">⚙️</button>
            <button onClick={() => supabase.auth.signOut().then(() => router.push('/login'))}
              className="w-8 h-8 glass-card flex items-center justify-center text-white/50 hover:text-red-400 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
        <div className="relative">
          <input value={search} onChange={e => handleSearch(e.target.value)}
            placeholder="Search @username…" className="glass-input pl-8 pr-4 py-2.5 text-sm" />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 text-sm">🔍</span>
        </div>
      </div>

      {search.length >= 2 && (
        <div className="absolute top-28 left-2 right-2 z-50 glass-card shadow-2xl animate-fade-in overflow-hidden">
          {results.length === 0
            ? <div className="p-4 text-center text-sm text-white/40">No users found</div>
            : results.map(u => (
              <button key={u.id} onClick={() => openDM(u)}
                className="w-full flex items-center gap-3 p-3 hover:bg-white/5 transition-colors text-left">
                <Avatar src={u.avatar_url} name={u.display_name ?? u.id} size="sm" />
                <div>
                  <div className="text-sm font-medium text-white">{u.display_name}</div>
                  <div className="text-xs text-white/40">@{u.username}</div>
                </div>
              </button>
            ))}
        </div>
      )}

      <div className="flex mx-4 mt-3 mb-1 gap-1">
        {(['chats', 'channels'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${tab === t ? 'text-pink-400' : 'text-white/40 hover:text-white/70'}`}
            style={tab === t ? { background: 'rgba(255,45,120,0.15)', border: '1px solid rgba(255,45,120,0.2)' } : {}}>
            {t === 'chats' ? '💬 Chats' : '📢 Channels'}
          </button>
        ))}
      </div>

      <button onClick={onFavoritesClick}
        className="mx-4 my-1 flex items-center gap-2 p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/5 transition-all text-sm">
        <span>⭐</span><span>Favorites</span>
      </button>

      <div className="flex-1 overflow-y-auto px-2 py-1 space-y-0.5">
        {tab === 'channels' && (
          <button onClick={createChannel}
            className="w-full flex items-center gap-2 p-2.5 rounded-xl text-sm transition-all"
            style={{ color: 'rgba(0,245,255,0.7)' }}>
            <span className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(0,245,255,0.1)', border: '1px solid rgba(0,245,255,0.2)' }}>+</span>
            New Channel
          </button>
        )}
        {filtered.length === 0 && (
          <div className="py-8 text-center text-sm text-white/25">
            {tab === 'chats' ? 'Search users to start chatting' : 'No channels yet'}
          </div>
        )}
        {filtered.map(conv => {
          const name = getName(conv)
          const isActive = selectedId === conv.id
          return (
            <button key={conv.id} onClick={() => { onSelect(conv.id); router.push(`/chat?id=${conv.id}`) }}
              className={`w-full flex items-center gap-3 p-2.5 text-left sidebar-item ${isActive ? 'active' : ''}`}>
              <Avatar src={getAvatar(conv)} name={name} size="md" online={conv.type === 'direct' ? true : undefined} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white truncate">{name}</span>
                  {conv.lastMessageAt && (
                    <span className="text-[10px] text-white/30 ml-1 flex-shrink-0">{formatMessageTime(conv.lastMessageAt)}</span>
                  )}
                </div>
                <p className="text-xs text-white/40 truncate mt-0.5">{conv.lastMessage || 'No messages yet'}</p>
              </div>
            </button>
          )
        })}
      </div>

      <div className="p-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
        <Link href="/settings" className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors">
          <Avatar src={currentUser.avatar_url} name={currentUser.display_name ?? currentUser.id} size="sm" online />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-white truncate">{currentUser.display_name}</div>
            <div className="text-xs truncate" style={{ color: 'rgba(0,245,255,0.6)' }}>@{currentUser.username}</div>
          </div>
        </Link>
      </div>
    </div>
  )
}
