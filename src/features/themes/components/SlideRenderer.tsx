import { useLayoutEffect, useRef } from 'react'
import { LAYOUTS, type Block } from '@/features/lesson-builder/services/builder'
import { cn } from '@/lib/utils/cn'
import { backgroundCss, FONTS, frameCss, type Theme } from '../utils/theme'

/** Dùng chung cho soạn bài, xem trước và trình chiếu. Chữ tự thu nhỏ khi nội dung dài. */
export function SlideRenderer({ theme, layout, blocks, bare, className, onClick }: {
  theme: Theme; layout: string; blocks: Block[]; bare?: boolean; className?: string; onClick?: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    const fit = () => {
      for (let size = 2.6; size >= 1.4; size -= 0.1) {
        el.style.fontSize = `${(el.clientWidth * size * theme.typography.scale) / 100}px`
        if (el.scrollHeight <= el.clientHeight) break
      }
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    void document.fonts.ready.then(fit)
    return () => observer.disconnect()
  })

  return (
    <div onClick={onClick} className={cn('aspect-video', className)} style={{ containerType: 'inline-size', background: bare ? undefined : backgroundCss(theme) }}>
      <div className="size-full p-[2.5cqw]">
        <div ref={ref} className={cn('size-full overflow-auto', (LAYOUTS[layout] ?? LAYOUTS.default).className)}
          style={{
            ...frameCss(theme), color: theme.colors.text, fontFamily: FONTS[theme.typography.body], lineHeight: theme.typography.lineHeight,
            padding: `${theme.layout.padding}cqw`, gap: `${theme.layout.gap}cqw`, textAlign: layout === 'center' ? 'center' : theme.layout.align,
          }}>
          {blocks.map((b) => b.type === 'code'
            ? <pre key={b.id} className="min-w-0 overflow-x-auto rounded-lg border-l-4 bg-[#0d1020] p-[0.8em] text-left text-[0.85em] text-[#eef0ff]"
                style={{ borderColor: theme.colors.accent, fontFamily: FONTS[theme.typography.code] }}>{b.content.text}</pre>
            : <p key={b.id} className="min-w-0 whitespace-pre-wrap break-words">{b.content.text}</p>)}
        </div>
      </div>
    </div>
  )
}
