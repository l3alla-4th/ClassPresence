import { Link } from 'react-router-dom'
import { UserRound } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'

const profileRoutes: Record<string, { label: string; href: string }> = {
  student: { label: 'Profil étudiant', href: '/student/profile' },
  professor: { label: 'Profil professeur', href: '/professor/profile' },
}

const ProfileShortcut = () => {
  const user = useAuthStore((state) => state.user)
  if (!user) {
    return null
  }
  const profile = profileRoutes[user.role]
  if (!profile) {
    return null
  }
  return (
    <Link
      to={profile.href}
      className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs text-white/70 hover:text-white"
    >
      <UserRound size={14} />
      {profile.label}
    </Link>
  )
}

export default ProfileShortcut
