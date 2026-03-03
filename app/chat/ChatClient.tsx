'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import ChatWindow from '@/components/ChatWindow'
import FavoritesPanel from '@/components/FavoritesPanel'
import type { Profile } from '@/lib/database.types'

export default function ChatClient({ initialProfile }: { initialProfile: Profile }) {
  const searchParams = useSearchParams()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showFavorites, setShowFavorites] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    const id = searchParams.get('id')
    const tab = searchParams.get('tab')
    if (id) { setSelectedId(id); setShowFavorites(false) }
    if (tab === 'favorites') { setShowFavorites(true); setSelectedId(null) }
  }, [searchParams])

  return (
    <div className="flex h-screen overflow-hidden">
      <button className="lg:hidden fixed top-4 left-4 z-50 w-10 h-10 glass-card flex items-center justify-center"
        onClick={() => setSidebarOpen(v => !v)}>
        <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16"/>
        </svg>
      </button>

      <div className={`fixed lg:relative z-40 h-full transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <Sidebar currentUser={initialProfile} selectedId={selectedId ?? undefined}
          onSelect={id => { setSelectedId(id); setShowFavorites(false); setSidebarOpen(false) }}
          onFavoritesClick={() => { setShowFavorites(true); setSelectedId(null); setSidebarOpen(false) }} />
      </div>

      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 bg-black/50 z-30" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="flex-1 overflow-hidden">
        {showFavorites ? (
          <FavoritesPanel currentUser={initialProfile} />
        ) : selectedId ? (
          <ChatWindow key={selectedId} conversationId={selectedId} currentUser={initialProfile} />
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-6 text-center p-8">
            <div className="w-24 h-24 rounded-3xl flex items-center justify-center text-4xl"
              style={{ background: 'linear-gradient(135deg,#ff2d78,#bf00ff)', boxShadow: '0 0 30px rgba(255,45,120,0.3)' }}>⚡</div>
            <div>
              <h2 className="text-2xl font-bold"
                style={{ background: 'linear-gradient(135deg,#ff2d78,#bf00ff,#00f5ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Welcome to DANGER
              </h2>
              <p className="text-white/40 mt-2 text-sm">Select a chat or search for users to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
