import { Outlet } from 'react-router-dom'
import AppShell from '@/components/layout/AppShell'

const AppLayout = () => (
  <AppShell>
    <Outlet />
  </AppShell>
)

export default AppLayout
