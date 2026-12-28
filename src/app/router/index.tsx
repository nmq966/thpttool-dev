import { createHashRouter } from 'react-router'
import { AppLayout } from '@/app/layouts/AppLayout'
import { Placeholder } from '@/components/shared/Placeholder'
import { DashboardPage } from '@/features/dashboard/components/DashboardPage'
import { navItems } from './nav'

export const router = createHashRouter([
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <DashboardPage /> },
      ...navItems.slice(1).map((n) => ({ path: n.path, element: <Placeholder title={n.label} /> })),
      { path: '*', element: <Placeholder title="Không tìm thấy trang" /> },
    ],
  },
])
