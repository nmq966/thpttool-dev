import { createHashRouter } from 'react-router'
import { AppLayout } from '@/app/layouts/AppLayout'
import { Placeholder } from '@/components/shared/Placeholder'
import { RouteError } from '@/components/shared/RouteError'
import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { LessonsPage } from '@/features/lessons/components/LessonsPage'
import { BuilderRoute } from '@/features/lesson-builder/components/BuilderPage'
import { DashboardPage } from '@/features/dashboard/components/DashboardPage'
import { navItems } from './nav'

export const router = createHashRouter([
  {
    element: <RequireAuth />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/lessons', element: <LessonsPage /> },
          { path: '/lessons/:lessonId', element: <BuilderRoute /> },
          ...navItems.slice(2).map((n) => ({ path: n.path, element: <Placeholder title={n.label} /> })),
          { path: '*', element: <Placeholder title="Không tìm thấy trang" /> },
        ],
      },
    ],
  },
])
