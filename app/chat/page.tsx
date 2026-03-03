import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import ChatClient from './ChatClient'

export default async function ChatPage() {
  const supabase = createServerClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .single()

  if (!profile) redirect('/login')
  return <ChatClient initialProfile={profile} />
}
