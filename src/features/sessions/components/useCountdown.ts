import { useEffect, useState } from 'react'

export function useCountdown(seconds: number, running: boolean, stamp: number) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    const end = Date.now() + seconds * 1000
    setLeft(seconds)
    if (!running) return
    const timer = setInterval(() => setLeft(Math.max(0, (end - Date.now()) / 1000)), 250)
    return () => clearInterval(timer)
  }, [seconds, running, stamp])
  return Math.ceil(left)
}
