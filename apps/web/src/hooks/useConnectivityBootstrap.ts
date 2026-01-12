import { useEffect } from 'react'
import { checkSupabaseHealth } from '@/lib/supabase/healthCheck'
import { checkPythonHealth } from '@/lib/backend'
import { useAppState } from '@/stores/appState'

const POLL_INTERVAL = 30000

export function useConnectivityBootstrap(interval = POLL_INTERVAL) {
  const setSupabaseStatus = useAppState((state) => state.setSupabaseStatus)
  const setPythonStatus = useAppState((state) => state.setPythonStatus)

  useEffect(() => {
    let cancelled = false

    async function runChecks() {
      const [supabaseResult, pythonResult] = await Promise.all([
        checkSupabaseHealth(),
        checkPythonHealth(),
      ])

      if (!cancelled) {
        setSupabaseStatus(supabaseResult)
        setPythonStatus(pythonResult)
      }
    }

    runChecks()
    const id = window.setInterval(runChecks, interval)

    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [interval, setSupabaseStatus, setPythonStatus])
}
