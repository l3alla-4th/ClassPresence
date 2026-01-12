import { useAppState } from '@/stores/appState'
import { ShieldAlert, WifiOff } from 'lucide-react'

const ConnectivityBanner = () => {
  const { supabaseOnline, pythonOnline, supabaseMessage, pythonMessage } = useAppState()
  if (supabaseOnline && pythonOnline) return null

  return (
    <div className="border-b border-amber-500/50 bg-amber-500/20 text-amber-100">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest">
          <WifiOff size={16} />
          Connectivité dégradée
        </div>
        <div className="space-y-1 text-white/90">
          {!supabaseOnline && (
            <p className="flex items-center gap-2">
              <ShieldAlert size={16} /> Supabase indisponible — {supabaseMessage ?? 'Reconnexion en cours'}
            </p>
          )}
          {!pythonOnline && (
            <p className="flex items-center gap-2">
              <ShieldAlert size={16} /> API biométrique indisponible — {pythonMessage ?? 'Vérifiez le backend Python'}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default ConnectivityBanner
