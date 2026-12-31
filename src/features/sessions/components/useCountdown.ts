import { useEffect, useState } from 'react'

export function useCountdown(seconds: number, running: boolean, stamp: number) {
  const key = `${stamp}:${seconds}:${running}`
  const [state, setState] = useState({ key, left: seconds })
  useEffect(() => {
    const end = Date.now() + seconds * 1000
    setState({ key, left: seconds })
    if (!running) return
    const timer = setInterval(() => setState({ key, left: Math.max(0, (end - Date.now()) / 1000) }), 250)
    return () => clearInterval(timer)
  }, [seconds, running, key])
  // Ngay khi dữ liệu mới về, state còn là của lần trước: không được coi là đã hết giờ
  return Math.ceil(state.key === key ? state.left : seconds)
}
