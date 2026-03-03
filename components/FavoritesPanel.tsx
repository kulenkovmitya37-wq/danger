'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import type { Profile, Message } from '@/lib/database.types'
import Avatar from './Avatar'
import { formatRelativeTime } from '@/lib/utils'

interface FavMsg extends Message { sender?: Profile; conversationName?: string }

export default function FavoritesPanel({ currentUser }: { currentUser: Profile }) {
  const [items, setItems] = useState<FavMsg[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    const { data: favs } = await supabase.from('favorites').select('message_id').eq('user_id', currentUser.id).order('created_at', { ascending: false })
    if (!favs?.length) { setLoading(false); return }
    const { data: msgs } = await supabase.from('messages').select('*').in('id', favs.map(f => f.message_id))
    if (!msgs) { setLoading(false); return }
    const rich: FavMsg[] = await Promise.all(msgs.map(async (msg) => {
      const { data: sender } = await supabase.from('profiles').select('*').eq('id', msg.sender_id ?? '').maybeSingle()
      const { data: conv } = await supabase.from('conversations').select('name,type').eq('id', msg.conversation_id).maybeSingle()
      return { ...msg, sender: sender ?? undefined, conversationName: conv?.name ?? (conv?.type === 'direct' ? 'Direct Message' : 'Chat') }
    }))
    setItems(rich)
    setLoading(false)
  }

  async function remove(messageId: string) {
    await supabase.from('favorites').delete().eq('message_id', messageId).eq('user_id', currentUser.id)
    setItems(prev => prev.filter(i => i.id !== messageId))
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-6 py-4 glass flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <span className="text-2xl">⭐</span>
        <div>
          <h2 className="font-semibold text-white">Favorites</h2>
          <p className="text-xs text-white/40">{items.length} saved messages</p>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <svg className="animate-spin h-6 w-6" style={{ color: '#ff2d78' }} viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <div className="text-5xl">⭐</div>
            <div className="text-center">
              <p className="text-white/50 font-medium">No favorites yet</p>
              <p className="text-white/25 text-sm mt-1">Hover a message → click ☆ to save it</p>
            </div>
          </div>
        ) : (
          items.map(item => (
            <div key={item.id} className="glass-card p-4 group animate-fade-in">
              <div className="flex items-start gap-3">
                <Avatar src={item.sender?.avatar_url} name={item.sender?.display_name ?? 'Unknown'} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium" style={{ color: '#ff2d78' }}>{item.sender?.display_name ?? 'Unknown'}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-white/30">{formatRelativeTime(item.created_at ?? '')}</span>
                      <button onClick={() => remove(item.id)}
                        className="opacity-0 group-hover:opacity-100 text-xs text-white/30 hover:text-red-400 transition-all">✕</button>
                    </div>
                  </div>
                  <p className="text-xs mb-2" style={{ color: 'rgba(0,245,255,0.5)' }}>from {item.conversationName}</p>
                  {item.image_url && (
                    <Image src={item.image_url} alt="saved" width={200} height={120}
                      className="rounded-lg object-cover mb-2 cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => window.open(item.image_url!, '_blank')} />
                  )}
                  {item.content && <p className="text-sm text-white/80">{item.content}</p>}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
