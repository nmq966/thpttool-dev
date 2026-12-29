import { useLayoutEffect, useRef } from 'react'
import { LAYOUTS, type Slide } from '@/features/lesson-builder/services/builder'

/** Khung 16:9 vừa mọi màn chiếu; chữ tự thu nhỏ khi nội dung dài, quá mức thì cuộn. */
export function Stage({ slide, onAdvance }: { slide: Slide; onAdvance: () => void }) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current!
    const fit = () => {
      for (let size = 2.6; size >= 1.4; size -= 0.1) {
        el.style.fontSize = `${(el.clientWidth * size) / 100}px`
        if (el.scrollHeight <= el.clientHeight) break
      }
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    void document.fonts.ready.then(fit)
    return () => observer.disconnect()
  }, [slide])

  return (
    <div ref={ref} onClick={() => !window.getSelection()?.toString() && onAdvance()}
      className={`aspect-video w-[min(100vw,calc(100dvh*16/9))] overflow-auto bg-surface p-[4%] leading-snug ${(LAYOUTS[slide.layout] ?? LAYOUTS.default).className}`}>
      {slide.lesson_blocks.map((b) => b.type === 'code'
        ? <pre key={b.id} className="min-w-0 overflow-x-auto rounded-lg bg-bg p-[0.8em] text-left font-mono text-[0.85em]">{b.content.text}</pre>
        : <p key={b.id} className="min-w-0 whitespace-pre-wrap break-words">{b.content.text}</p>)}
    </div>
  )
}
