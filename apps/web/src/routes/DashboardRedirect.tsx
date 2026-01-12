import { Navigate } from 'react-router-dom'
import { useAuthStore, type UserRole } from '@/stores/authStore'

const roleHome: Record<UserRole, string> = {
  student: '/student',
  professor: '/professor',
  admin: '/admin',
}

const DashboardRedirect = () => {
  const user = useAuthStore((state) => state.user)
  if (!user) return <Navigate to="/auth/login" replace />
  const target = roleHome[user.role] ?? '/'
  return <Navigate to={target} replace />
}

export default DashboardRedirect
