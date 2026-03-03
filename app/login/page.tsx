'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    if (authError) { setError(authError.message); setLoading(false) }
    else { router.push('/chat'); router.refresh() }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-mesh p-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full blur-3xl" style={{ background: 'rgba(255,45,120,0.08)' }} />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full blur-3xl" style={{ background: 'rgba(0,245,255,0.07)' }} />
      </div>
      <div className="w-full max-w-md relative">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 text-2xl"
            style={{ background: 'linear-gradient(135deg,#ff2d78,#bf00ff)', boxShadow: '0 0 20px rgba(255,45,120,0.4)' }}>⚡</div>
          <h1 className="text-4xl font-bold"
            style={{ background: 'linear-gradient(135deg,#ff2d78,#bf00ff,#00f5ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            DANGER
          </h1>
          <p className="text-white/40 mt-1 text-sm">The most dangerous messenger</p>
        </div>
        <div className="gradient-border p-8">
          <h2 className="text-xl font-semibold text-white mb-6">Sign In</h2>
          {error && (
            <div className="mb-4 p-3 rounded-lg text-sm animate-fade-in"
              style={{ background: 'rgba(255,45,120,0.1)', border: '1px solid rgba(255,45,120,0.3)', color: '#ff2d78' }}>
              {error}
            </div>
          )}
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-sm mb-2 text-white/60">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                className="glass-input px-4 py-3 text-sm" placeholder="your@email.com" required />
            </div>
            <div>
              <label className="block text-sm mb-2 text-white/60">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                className="glass-input px-4 py-3 text-sm" placeholder="••••••••" required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-sm mt-2">
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-white/40">
            No account?{' '}
            <Link href="/register" style={{ color: '#ff2d78' }} className="hover:opacity-80 transition-opacity">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
