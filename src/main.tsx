import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/lexend/400.css'
import '@fontsource/nunito/400.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { UpdatePrompt } from '@/components/shared/UpdatePrompt'
import { QueryProvider } from '@/app/providers/QueryProvider'
import { router } from '@/app/router'
import '@/styles/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryProvider><RouterProvider router={router} /><UpdatePrompt /></QueryProvider>
  </StrictMode>,
)
