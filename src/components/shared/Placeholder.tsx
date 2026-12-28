import { Link } from 'react-router'

export function Placeholder({ title }: { title: string }) {
  return (
    <>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-muted">Phần này chưa được xây dựng. <Link to="/" className="text-brand underline">Về trang tổng quan</Link></p>
    </>
  )
}
