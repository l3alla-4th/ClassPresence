import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { useAuthStore, type UserRole } from '@/stores/authStore'
import { toast } from 'sonner'

const LoginPage = () => {
  const login = useAuthStore((state) => state.login)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string })?.from

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    try {
      const user = await login(identifier, password)
      toast.success('Connexion réussie', { description: user.role === 'admin' ? 'Mode administrateur' : undefined })
      const roleHome: Record<UserRole, string> = {
        student: '/student',
        professor: '/professor',
        admin: '/admin',
      }
      const allowedRoutes: Record<UserRole, string[]> = {
        student: ['/student'],
        professor: ['/professor'],
        admin: ['/admin'],
      }
      const fallback = roleHome[user.role]
      const sanitizedFrom = from && allowedRoutes[user.role].some((route) => from.startsWith(route)) ? from : undefined
      const target = sanitizedFrom ?? fallback
      navigate(target, { replace: true })
    } catch (error) {
      toast.error('Connexion impossible', { description: (error as Error).message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <label className="text-sm text-white/70" htmlFor="identifier">
          Identifiant (utilisez "admin" pour le portail admin)
        </label>
        <Input
          id="identifier"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          placeholder="Identifiant"
          required
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm text-white/70" htmlFor="password">
          Mot de passe
        </label>
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
          required
        />
      </div>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? 'Connexion…' : 'Se connecter'}
      </Button>
      <p className="text-center text-sm text-white/70">
        Pas encore de compte?{' '}
        <Link to="/auth/register" className="text-brand-300 underline">
          Créer un accès
        </Link>
      </p>
    </form>
  )
}

export default LoginPage
