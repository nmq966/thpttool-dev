import { Outlet } from 'react-router'
import { useSession } from '../hooks/useSession'
import { LoginPage } from './LoginPage'

/** Chỉ điều khiển giao diện. Dữ liệu phải được bảo vệ bằng RLS. */
export function RequireAuth() {
  const session = useSession()
  if (session === undefined) return <p className="p-8 text-muted">Đang kiểm tra đăng nhập…</p>
  return session ? <Outlet /> : <LoginPage />
}
