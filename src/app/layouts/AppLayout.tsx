import { Menu, PanelLeft, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { SignOutButton } from '@/features/auth/components/SignOutButton'
import { navItems } from '@/app/router/nav'
import { cn } from '@/lib/utils/cn'
import { useSidebar } from '@/stores/sidebar'

export function AppLayout() {
  const { collapsed, toggle } = useSidebar()
  const [open, setOpen] = useState(false)
  return (
    <div className="flex min-h-screen">
      {open && <div className="fixed inset-0 z-10 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <aside className={cn('fixed inset-y-0 left-0 z-20 w-64 flex-col border-r border-line bg-surface p-3 md:sticky md:top-0 md:flex md:h-screen', open ? 'flex' : 'hidden', collapsed && 'md:w-[4.5rem]')}>
        <div className="mb-4 flex h-10 items-center justify-between px-2">
          <strong className={cn('text-lg text-brand', collapsed && 'md:hidden')}>THPTTool</strong>
          <button className="hidden p-1 md:block" onClick={toggle} aria-label={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}><PanelLeft size={20} /></button>
          <button className="p-1 md:hidden" onClick={() => setOpen(false)} aria-label="Đóng menu"><X size={20} /></button>
        </div>
        <nav className="space-y-1">
          {navItems.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === '/'} title={label} aria-label={label} onClick={() => setOpen(false)}
              className={({ isActive }) => cn('flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm', isActive ? 'bg-brand-soft font-semibold' : 'text-muted hover:bg-brand-soft')}>
              <Icon size={20} className="shrink-0" />
              <span className={cn(collapsed && 'md:hidden')}>{label}</span>
            </NavLink>
          ))}
        </nav>
        <SignOutButton collapsed={collapsed} />
      </aside>
      <main className="min-w-0 flex-1 p-5 md:p-8">
        <button className="mb-4 p-2 md:hidden" onClick={() => setOpen(true)} aria-label="Mở menu"><Menu /></button>
        <Outlet />
      </main>
    </div>
  )
}
