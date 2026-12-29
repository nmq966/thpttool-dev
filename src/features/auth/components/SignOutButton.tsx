import { useMutation } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { signOut } from '../services/auth'

export function SignOutButton({ collapsed }: { collapsed: boolean }) {
  const logout = useMutation({ mutationFn: signOut })
  return (
    <div className="mt-auto">
      {logout.isError && <p role="alert" className="px-3 text-xs">⚠ {logout.error.message}</p>}
      <button type="button" onClick={() => logout.mutate()} disabled={logout.isPending} aria-label="Đăng xuất" title="Đăng xuất"
        className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted hover:bg-brand-soft">
        <LogOut size={20} className="shrink-0" />
        <span className={cn(collapsed && 'md:hidden')}>Đăng xuất</span>
      </button>
    </div>
  )
}
