import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Toaster } from 'sonner'
import ConnectivityBanner from '@/components/layout/ConnectivityBanner'
import { useConnectivityBootstrap } from '@/hooks/useConnectivityBootstrap'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

const AppProviders = ({ children }: { children: ReactNode }) => {
  useConnectivityBootstrap()

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <ConnectivityBanner />
        {children}
      </div>
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  )
}

export default AppProviders
