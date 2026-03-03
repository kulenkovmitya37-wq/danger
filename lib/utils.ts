import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns'

export function formatMessageTime(dateStr: string): string {
  const date = new Date(dateStr)
  if (isToday(date)) return format(date, 'HH:mm')
  if (isYesterday(date)) return 'Yesterday'
  return format(date, 'MMM d')
}

export function formatRelativeTime(dateStr: string): string {
  return formatDistanceToNow(new Date(dateStr), { addSuffix: true })
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function avatarGradient(str: string): string {
  const gradients = [
    'from-pink-500 to-purple-600',
    'from-cyan-400 to-blue-600',
    'from-green-400 to-cyan-500',
    'from-orange-400 to-pink-500',
    'from-purple-500 to-cyan-400',
    'from-yellow-400 to-green-500',
  ]
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }
  return gradients[Math.abs(hash) % gradients.length]
}
