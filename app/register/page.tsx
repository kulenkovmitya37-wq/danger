'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ email: '', password: '', username: '', displayName: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function setField(k: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }))
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const username = form.username.toLowerCase().replace(/[^a-z0-9_]/g, '')
    if (username.length < 3) { setError('Username must be ≥ 3 chars (a-z, 0-9, _)'); setLoading(false); return }

    const { data: existing } = await supabase.from('profiles').select('id').eq('username', username).maybeSingle()
    if (existing) { setError('Username already taken'); setLoading(false); return }

    const { error: authError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { username, display_name: form.displayName || username } },
    })
    if (authError) { setError(authError.message); setLoading(false) }
    else { router.push('/chat'); router.refresh() }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-mesh p-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full blur-3xl" style={{ background: 'rgba(191,0,255,0.08)' }} />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full blur-3xl" style={{ background: 'rgba(57,255,20,0.05)' }} />
      </div>
      <div className="w-full max-w-md relative">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 text-2xl"
            style={{ background: 'linear-gradient(135deg,#ff2d78,#bf00ff)', boxShadow: '0 0 20px rgba(255,45,120,0.4)' }}>⚡</div>
          <h1 className="text-4xl font-bold"
            style={{ background: 'linear-gradient(135deg,#ff2d78,#bf00ff,#00f5ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            DANGER
          </h1>
          <p className="text-white/40 mt-1 text-sm">Join the danger zone</p>
        </div>
        <div className="gradient-border p-8">
          <h2 className="text-xl font-semibold text-white mb-6">Create Account</h2>
          {error && (
            <div className="mb-4 p-3 rounded-lg text-sm animate-fade-in"
              style={{ background: 'rgba(255,45,120,0.1)', border: '1px solid rgba(255,45,120,0.3)', color: '#ff2d78' }}>
              {error}
            </div>
          )}
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm mb-2 text-white/60">Username</label>
                <input type="text" value={form.username} onChange={setField('username')}
                  className="glass-input px-4 py-3 text-sm" placeholder="cooluser" required />
              </div>
              <div>
                <label className="block text-sm mb-2 text-white/60">Display Name</label>
                <input type="text" value={form.displayName} onChange={setField('displayName')}
                  className="glass-input px-4 py-3 text-sm" placeholder="Cool User" />
              </div>
            </div>
            <div>
              <label className="block text-sm mb-2 text-white/60">Email</label>
              <input type="email" value={form.email} onChange={setField('email')}
                className="glass-input px-4 py-3 text-sm" placeholder="your@email.com" required />
            </div>
            <div>
              <label className="block text-sm mb-2 text-white/60">Password</label>
              <input type="password" value={form.password} onChange={setField('password')}
                className="glass-input px-4 py-3 text-sm" placeholder="••••••••" minLength={6} required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-sm">
              {loading ? 'Creating…' : 'Create Account'}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-white/40">
            Already have an account?{' '}
            <Link href="/login" style={{ color: '#ff2d78' }} className="hover:opacity-80 transition-opacity">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
