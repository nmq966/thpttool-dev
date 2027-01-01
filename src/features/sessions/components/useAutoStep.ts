import { useEffect, useRef, useState } from 'react'

/** Đếm ngược từng giây rồi chạy bước kế đúng một lần. key = null nghĩa là không có bước nào. */
export function useAutoStep(key: string | null, seconds: number, frozen: boolean, run: () => void) {
  const [state, setState] = useState({ key, left: seconds })
  const left = state.key === key ? state.left : seconds
  const latest = useRef(run)
  useEffect(() => { latest.current = run })
  useEffect(() => {
    if (key === null || frozen || left <= 0) return
    const timer = setTimeout(() => {
      setState({ key, left: left - 1 })
      if (left === 1) latest.current()
    }, 1000)
    return () => clearTimeout(timer)
  }, [key, left, frozen])
  return left
}
