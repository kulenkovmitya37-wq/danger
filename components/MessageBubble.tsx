'use client'

import { useState } from 'react'
import Image from 'next/image'
import Avatar from './Avatar'
import { formatMessageTime } from '@/lib/utils'
import type { Profile, Message } from '@/lib/database.types'

interface RichMessage extends Message {
  sender?: Profile
  reactions?: { emoji: string; count: number; userReacted: boolean }[]
  isFavorited?: boolean
}

const QUICK = ['❤️','😂','🔥','👍','😮','💀']

export default function MessageBubble({ message, isOwn, onReact, onFavorite }: {
  message: RichMessage; isOwn: boolean
  onReact: (id: string, emoji: string) => void
  onFavorite: (id: string, isFav: boolean) => void
}) {
  const [hover, setHover] = useState(false)
  const [picker, setPicker] = useState(false)
  const senderName = message.sender?.display_name ?? 'Unknown'

  return (
    <div className={`group flex items-end gap-2 animate-msg-in ${isOwn ? 'flex-row-reverse' : ''}`}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setPicker(false) }}>
      {!isOwn && <Avatar src={message.sender?.avatar_url} name={senderName} size="sm" />}
      <div className={`max-w-[70%] flex flex-col gap-1 ${isOwn ? 'items-end' : 'items-start'}`}>
        {!isOwn && <span className="text-xs px-1" style={{ color: 'rgba(255,45,120,0.8)' }}>{senderName}</span>}
        <div className="relative">
          <div className={`rounded-2xl overflow-hidden ${isOwn ? 'msg-own rounded-br-sm' : 'msg-other rounded-bl-sm'}`}>
            {message.image_url && (
              <Image src={message.image_url} alt="img" width={300} height={200}
                className="object-cover max-h-64 w-full cursor-pointer hover:opacity-90 transition-opacity"
                onClick={() => window.open(message.image_url!, '_blank')} />
            )}
            {message.content && (
              <p className="px-4 py-2.5 text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.88)' }}>
                {message.content}
              </p>
            )}
          </div>
          <div className={`flex items-center gap-1 mt-0.5 px-1 ${isOwn ? 'justify-end' : ''}`}>
            <span className="text-[10px] text-white/25">{formatMessageTime(message.created_at ?? '')}</span>
            {message.isFavorited && <span className="text-[10px]">⭐</span>}
          </div>
          {hover && (
            <div className={`absolute -top-10 flex items-center gap-1 animate-fade-in z-10 ${isOwn ? 'right-0' : 'left-0'}`}>
              {picker && (
                <div className="flex gap-1 glass-card px-2 py-1.5 rounded-full" style={{ border: '1px solid rgba(255,255,255,0.07)' }}>
                  {QUICK.map(e => (
                    <button key={e} onClick={() => { onReact(message.id, e); setPicker(false) }}
                      className="text-base hover:scale-125 transition-transform">{e}</button>
                  ))}
                </div>
              )}
              <button onClick={() => setPicker(v => !v)}
                className="w-7 h-7 glass-card rounded-full flex items-center justify-center text-sm hover:bg-white/10 transition-colors"
                style={{ border: '1px solid rgba(255,255,255,0.07)' }}>😊</button>
              <button onClick={() => onFavorite(message.id, message.isFavorited ?? false)}
                className="w-7 h-7 glass-card rounded-full flex items-center justify-center text-sm hover:bg-white/10 transition-colors"
                style={{ border: '1px solid rgba(255,255,255,0.07)' }}>
                {message.isFavorited ? '⭐' : '☆'}
              </button>
            </div>
          )}
        </div>
        {(message.reactions?.length ?? 0) > 0 && (
          <div className={`flex flex-wrap gap-1 px-1 ${isOwn ? 'justify-end' : ''}`}>
            {message.reactions!.map(r => (
              <button key={r.emoji} onClick={() => onReact(message.id, r.emoji)}
                className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs transition-all"
                style={{
                  background: r.userReacted ? 'rgba(255,45,120,0.2)' : 'rgba(255,255,255,0.05)',
                  border: `1px solid ${r.userReacted ? 'rgba(255,45,120,0.3)' : 'rgba(255,255,255,0.1)'}`,
                  color: r.userReacted ? '#ff2d78' : 'rgba(255,255,255,0.6)',
                }}>
                <span>{r.emoji}</span><span>{r.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
