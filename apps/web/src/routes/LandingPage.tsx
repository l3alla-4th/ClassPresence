import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

const tiles = [
  { title: 'Étudiants', description: 'Marquage GPS + caméra, historique, biométrie.', to: '/student' },
  { title: 'Professeurs', description: 'Suivi des sessions en direct et rapports.', to: '/professor' },
  { title: 'Administrateurs', description: 'Gestion utilisateurs, seeds, monitoring global.', to: '/admin' },
]

const LandingPage = () => (
  <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
    {tiles.map((tile) => (
      <Link
        key={tile.title}
        to={tile.to}
        className="group rounded-3xl border border-white/10 bg-white/5 p-6 shadow-card transition hover:-translate-y-1"
      >
        <p className="text-xs uppercase tracking-[0.4em] text-brand-200">Portail</p>
        <h2 className="mt-2 text-2xl font-semibold text-white">{tile.title}</h2>
        <p className="mt-2 text-white/70">{tile.description}</p>
        <div className="mt-6 flex items-center gap-2 text-brand-200">
          Accéder <ArrowRight className="transition group-hover:translate-x-1" />
        </div>
      </Link>
    ))}
  </section>
)

export default LandingPage
