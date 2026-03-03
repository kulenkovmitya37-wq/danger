import Image from 'next/image'
import { getInitials, avatarGradient } from '@/lib/utils'

interface AvatarProps {
  src?: string | null
  name: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  online?: boolean
}

const sizeMap = {
  sm: { box: 'w-8 h-8', text: 'text-xs', dot: 'w-2 h-2' },
  md: { box: 'w-10 h-10', text: 'text-sm', dot: 'w-2.5 h-2.5' },
  lg: { box: 'w-12 h-12', text: 'text-base', dot: 'w-3 h-3' },
  xl: { box: 'w-20 h-20', text: 'text-2xl', dot: 'w-3.5 h-3.5' },
}

export default function Avatar({ src, name, size = 'md', online }: AvatarProps) {
  const s = sizeMap[size]
  return (
    <div className={`relative flex-shrink-0 ${s.box}`}>
      {src ? (
        <Image src={src} alt={name} fill className="rounded-full object-cover" sizes="80px" />
      ) : (
        <div className={`${s.box} rounded-full bg-gradient-to-br ${avatarGradient(name)} flex items-center justify-center font-semibold text-white ${s.text}`}>
          {getInitials(name)}
        </div>
      )}
      {online !== undefined && (
        <span className={`absolute bottom-0 right-0 ${s.dot} rounded-full border-2`}
          style={{
            borderColor: '#0a0a14',
            background: online ? '#39ff14' : 'rgba(255,255,255,0.25)',
            boxShadow: online ? '0 0 6px #39ff14' : 'none',
          }} />
      )}
    </div>
  )
}
