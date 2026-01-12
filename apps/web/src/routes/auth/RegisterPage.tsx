import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Button from '@/components/ui/Button'
import { useAuthStore, type UserRole } from '@/stores/authStore'
import { toast } from 'sonner'

const RegisterPage = () => {
  const register = useAuthStore((state) => state.register)
  const [fullName, setFullName] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [pin, setPin] = useState('')
  const [center, setCenter] = useState('')
  const [group, setGroup] = useState('')
  const [branch, setBranch] = useState('')
  const [professorCode, setProfessorCode] = useState('')
  const [role, setRole] = useState<UserRole>('student')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const isStudent = role === 'student'
  const isProfessor = role === 'professor'

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    try {
      await register({
        identifier,
        password,
        role,
        fullName,
        pin,
        center: isStudent ? center : undefined,
        group: isStudent ? group : undefined,
        branch: isStudent ? branch : undefined,
        professorCode: isProfessor ? professorCode : undefined,
      })
      toast.success('Compte créé', { description: 'Vous pouvez maintenant vous connecter' })
      navigate('/auth/login', { replace: true })
    } catch (error) {
      toast.error('Inscription impossible', { description: (error as Error).message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <label className="text-sm text-white/70" htmlFor="fullName">
          Nom complet
        </label>
        <Input
          id="fullName"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="Jane Doe"
          required
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm text-white/70" htmlFor="pin">
          Code PIN (4 à 6 chiffres)
        </label>
        <Input
          id="pin"
          type="password"
          value={pin}
          inputMode="numeric"
          pattern="[0-9]{4,6}"
          title="4 à 6 chiffres"
          onChange={(event) => setPin(event.target.value)}
          placeholder="1234"
          required
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm text-white/70" htmlFor="identifier">
          Identifiant unique (ex: email ou matricule)
        </label>
        <Input
          id="identifier"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          placeholder="jane.doe@campus.fr"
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
          minLength={4}
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm text-white/70" htmlFor="role">
          Rôle
        </label>
        <Select id="role" value={role} onChange={(event) => setRole(event.target.value as UserRole)}>
          <option value="student">Étudiant</option>
          <option value="professor">Professeur</option>
        </Select>
      </div>
      {isStudent && (
        <div className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs uppercase tracking-[0.3em] text-white/50">Informations campus</p>
          <div className="space-y-2">
            <label className="text-sm text-white/70" htmlFor="center">
              Centre
            </label>
            <Input id="center" value={center} onChange={(event) => setCenter(event.target.value)} placeholder="Campus Rabat" required={isStudent} />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-white/70" htmlFor="group">
              Groupe
            </label>
            <Input id="group" value={group} onChange={(event) => setGroup(event.target.value)} placeholder="Groupe A" required={isStudent} />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-white/70" htmlFor="branch">
              Filière / Branche
            </label>
            <Input id="branch" value={branch} onChange={(event) => setBranch(event.target.value)} placeholder="Ingénierie logicielle" required={isStudent} />
          </div>
        </div>
      )}
      {isProfessor && (
        <div className="space-y-2">
          <label className="text-sm text-white/70" htmlFor="professorCode">
            Code professeur (fourni par l'admin)
          </label>
          <Input
            id="professorCode"
            value={professorCode}
            onChange={(event) => setProfessorCode(event.target.value)}
            placeholder="Code de 6 chiffres"
            inputMode="numeric"
            pattern="\d{6}"
            required={isProfessor}
          />
          <p className="text-xs text-white/60">
            Ce code change toutes les 30 minutes et est visible sur l'espace admin.
          </p>
        </div>
      )}
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? 'Enregistrement…' : 'Créer un compte'}
      </Button>
      <p className="text-center text-sm text-white/70">
        Déjà inscrit ?{' '}
        <Link to="/auth/login" className="text-brand-300 underline">
          Se connecter
        </Link>
      </p>
    </form>
  )
}

export default RegisterPage
