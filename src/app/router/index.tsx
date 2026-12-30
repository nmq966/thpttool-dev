import { createHashRouter } from 'react-router'
import { AppLayout } from '@/app/layouts/AppLayout'
import { Placeholder } from '@/components/shared/Placeholder'
import { RouteError } from '@/components/shared/RouteError'
import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { LessonsPage } from '@/features/lessons/components/LessonsPage'
import { BuilderRoute } from '@/features/lesson-builder/components/BuilderPage'
import { PreviewPage } from '@/features/lesson-builder/components/PreviewPage'
import { PresentPage } from '@/features/presentation/components/PresentPage'
import { MediaPage } from '@/features/media-library/components/MediaPage'
import { ActivitiesPage } from '@/features/activities/components/ActivitiesPage'
import { HostPage } from '@/features/sessions/components/HostPage'
import { DashboardPage } from '@/features/dashboard/components/DashboardPage'
import { navItems } from './nav'

export const router = createHashRouter([
  { path: '/join/:code?', lazy: () => import('@/features/sessions/components/JoinPage'), errorElement: <RouteError />, hydrateFallbackElement: <p className="p-8">Đang tải…</p> },
  {
    element: <RequireAuth />,
    errorElement: <RouteError />,
    children: [
      { path: '/present/:lessonId', element: <PresentPage /> },
      { path: '/host/:sessionId', element: <HostPage /> },
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/lessons', element: <LessonsPage /> },
          { path: '/lessons/:lessonId', element: <BuilderRoute /> },
          { path: '/lessons/:lessonId/preview', element: <PreviewPage /> },
          { path: '/media', element: <MediaPage /> },
          { path: '/activities', element: <ActivitiesPage /> },
          ...navItems.slice(2).map((n) => ({ path: n.path, element: <Placeholder title={n.label} /> })),
          { path: '*', element: <Placeholder title="Không tìm thấy trang" /> },
        ],
      },
    ],
  },
])
