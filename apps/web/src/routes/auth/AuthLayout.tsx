import { Outlet } from 'react-router-dom'

const AuthLayout = () => (
  <div className="min-h-screen bg-slate-950 text-white">
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-brand-200">SmartPresence</p>
          <h1 className="text-2xl font-semibold">Accès sécurisé</h1>
        </div>
        <Outlet />
      </div>
    </div>
  </div>
)

export default AuthLayout
