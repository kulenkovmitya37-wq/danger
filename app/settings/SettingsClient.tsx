'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import type { Database, Profile } from '@/lib/database.types'
import Avatar from '@/components/Avatar'

type ProfileUpdate = Database['public']['Tables']['profiles']['Update']

const STATUSES = ['🟢 Online', '🔴 Do not disturb', '🌙 Away', '👻 Invisible', '☕ In a meeting']

export default function SettingsClient({ initialProfile }: { initialProfile: Profile }) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [profile, setProfile] = useState<Profile>(initialProfile)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  async function uploadAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const ext = file.name.split('.').pop()
    const path = `${profile.id}/avatar.${ext}`
    const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
    if (upErr) { setError(upErr.message); setUploading(false); return }
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
    setProfile(p => ({ ...p, avatar_url: publicUrl }))
    setUploading(false)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')

    if (profile.username !== initialProfile.username) {
      const { data: taken } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', profile.username ?? '')
        .neq('id', profile.id)
        .maybeSingle()
      if (taken) { setError('Username already taken'); setSaving(false); return }
    }

    const updateData: ProfileUpdate = {
      username: profile.username,
      display_name: profile.display_name,
      avatar_url: profile.avatar_url,
      status: profile.status,
      bio: profile.bio,
      updated_at: new Date().toISOString(),
    }

    const { error: updateErr } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', profile.id)

    if (updateErr) { setError(updateErr.message) }
    else { setSaved(true); setTimeout(() => setSaved(false), 3000) }
    setSaving(false)
  }

  async function signOut() {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  return (
    <div className="min-h-screen bg-mesh p-4 lg:p-8 overflow-y-auto">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => router.push('/chat')}
            className="w-10 h-10 glass-card flex items-center justify-center text-white/50 hover:text-white transition-colors">
            ←
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">Settings</h1>
            <p className="text-sm text-white/40">Customize your profile</p>
          </div>
        </div>

        <div className="gradient-border p-8 space-y-8">
          <div className="flex items-center gap-6">
            <div className="relative">
              <Avatar src={profile.avatar_url} name={profile.display_name ?? 'User'} size="xl" />
              <button onClick={() => fileRef.current?.click()} disabled={uploading}
                className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity text-white text-sm">
                {uploading ? '…' : '📷'}
              </button>
              <input ref={fileRef} type="file" accept="image/*" onChange={uploadAvatar} className="hidden" />
            </div>
            <div>
              <h3 className="font-semibold text-white">{profile.display_name}</h3>
              <p className="text-sm" style={{ color: '#00f5ff', opacity: 0.7 }}>@{profile.username}</p>
              <button onClick={() => fileRef.current?.click()}
                className="mt-2 text-xs hover:opacity-70 transition-opacity" style={{ color: '#ff2d78' }}>
                Change avatar
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg text-sm"
              style={{ background: 'rgba(255,45,120,0.1)', border: '1px solid rgba(255,45,120,0.3)', color: '#ff2d78' }}>
              {error}
            </div>
          )}
          {saved && (
            <div className="p-3 rounded-lg text-sm animate-fade-in"
              style={{ background: 'rgba(57,255,20,0.1)', border: '1px solid rgba(57,255,20,0.3)', color: '#39ff14' }}>
              ✓ Saved!
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm mb-2 text-white/60">Display Name</label>
                <input type="text" value={profile.display_name ?? ''}
                  onChange={e => setProfile(p => ({ ...p, display_name: e.target.value }))}
                  className="glass-input px-4 py-3 text-sm" required />
              </div>
              <div>
                <label className="block text-sm mb-2 text-white/60">Username</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: 'rgba(0,245,255,0.5)' }}>@</span>
                  <input type="text" value={profile.username ?? ''}
                    onChange={e => setProfile(p => ({ ...p, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') }))}
                    className="glass-input pl-7 pr-4 py-3 text-sm" required />
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm mb-2 text-white/60">Status</label>
              <select value={profile.status ?? ''}
                onChange={e => setProfile(p => ({ ...p, status: e.target.value || null }))}
                className="glass-input px-4 py-3 text-sm appearance-none">
                <option value="">No status</option>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm mb-2 text-white/60">Bio</label>
              <textarea value={profile.bio ?? ''}
                onChange={e => setProfile(p => ({ ...p, bio: e.target.value || null }))}
                className="glass-input px-4 py-3 text-sm resize-none" rows={3}
                placeholder="Tell people about yourself…" />
            </div>
            <button type="submit" disabled={saving} className="btn-primary w-full py-3 text-sm">
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </form>

          <div className="border-t pt-6" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
            <button onClick={signOut}
              className="w-full py-3 rounded-xl text-sm font-medium transition-colors"
              style={{ border: '1px solid rgba(255,45,120,0.2)', background: 'rgba(255,45,120,0.05)', color: '#ff2d78' }}>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
