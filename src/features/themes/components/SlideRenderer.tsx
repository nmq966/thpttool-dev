import { useLayoutEffect, useRef } from 'react'
import { LAYOUTS, type Block } from '@/features/lesson-builder/services/builder'
import { InlineText, type TextEdit } from '@/features/lesson-builder/components/InlineText'
import { MediaView } from '@/features/lesson-builder/components/MediaView'
import { cn } from '@/lib/utils/cn'
import { BASE_FONT, DEFAULT_FRAME, parseFrame } from '@/features/lesson-builder/utils/frame'
import { Backdrop } from './Backdrop'
import { boxCss, styleCss } from '@/features/lesson-builder/utils/style'
import { groupVisual } from '../utils/group'
import { FONTS, frameCss, type Theme } from '../utils/theme'

/** Dùng chung cho soạn bài, xem trước và trình chiếu. Chữ tự thu nhỏ khi nội dung dài. */
export function SlideRenderer({ theme, layout, blocks, bare, plain, onStart, onSelect, selectedId, thumbnail, className, onClick, onOverflow, edit }: {
  edit?: TextEdit
  theme: Theme; layout: string; blocks: Block[]; bare?: boolean; onSelect?: (id: string) => void; selectedId?: string; thumbnail?: boolean; onStart?: (block: Block) => void; plain?: boolean; className?: string; onClick?: () => void; onOverflow?: (overflow: boolean) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  // Slide cũ chưa có vị trí vẫn dựng theo bố cục tự động cho tới khi được mở trong trình soạn
  const free = blocks.length === 0 || blocks.some((b) => parseFrame(b.frame))
  // Chỉ đo lại cỡ chữ khi thứ ảnh hưởng đến kích thước thay đổi
  const signature = JSON.stringify([layout, theme.typography, theme.layout, theme.frame.borderWidth, blocks.map((b) => [b.id, b.type, b.content, b.style, b.asset_id, b.frame])])
  useLayoutEffect(() => {
    const el = ref.current!
    const fit = () => {
      const overflows = (size: number) => {
        el.style.fontSize = `${(el.clientWidth * size * theme.typography.scale) / 100}px`
        return el.scrollHeight > el.clientHeight + 1
      }
      // Tìm nhị phân cỡ lớn nhất còn vừa, thay vì thử lần lượt từng nấc
      let low = 11
      let high = 26
      if (overflows(high / 10)) {
        while (high - low > 1) {
          const mid = (low + high) >> 1
          if (overflows(mid / 10)) high = mid
          else low = mid
        }
        onOverflow?.(overflows(low / 10))
      } else onOverflow?.(false)
    }
    // Bố cục tự do: cỡ chữ cố định, chỉ cảnh báo khi block lòi ra ngoài
    const place = () => {
      el.style.fontSize = `${(el.clientWidth * BASE_FONT * theme.typography.scale) / 100}px`
      onOverflow?.([...el.children].some((c) => (c as HTMLElement).offsetTop + (c as HTMLElement).offsetHeight > el.clientHeight + 1))
    }
    const apply = free ? place : fit
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(el)
    void document.fonts.ready.then(apply)
    return () => observer.disconnect()
  }, [signature, onOverflow]) // eslint-disable-line react-hooks/exhaustive-deps

  // Đang soạn: bấm để chọn; block rỗng có chữ gợi ý để bấm được
  const mark = (b: Block) => ({ ...(!free && { 'data-block': b.id }), ...(onSelect && edit?.id !== b.id && {
    onClick: () => onSelect(b.id), 'data-selected': b.id === selectedId, role: 'button', tabIndex: 0,
    onKeyDown: (e: React.KeyboardEvent) => e.key === 'Enter' && onSelect(b.id),
  }) })
  const empty = onSelect ? 'Bấm hai lần để nhập nội dung' : ''
  const text = (b: Block) => edit?.id === b.id
    ? <InlineText value={b.content.text ?? ''} code={b.type === 'code'} onChange={edit.onChange} onDone={edit.onDone} />
    : b.content.text || empty
  const renderBlock = (b: Block) => b.type === 'activity' ? (
    // Không hiện câu hỏi và đáp án trên slide
    <div key={b.id} {...mark(b)} className="block-item min-w-0 shrink-0 rounded-lg border-2 border-dashed p-[1em] text-center" style={{ borderColor: theme.colors.accent, ...boxCss(b.style) }}>
      <p className="font-semibold">🎮 {b.content.title ?? 'Chưa chọn hoạt động'}</p>
      {b.content.questions && <p className="text-[0.8em] opacity-80">{b.content.questions.length} câu hỏi</p>}
      {onStart && b.content.questions && <button type="button" className="mt-[0.5em] rounded-lg border-2 px-[1em] py-[0.3em] font-semibold" style={{ borderColor: theme.colors.accent }} onClick={() => onStart(b)}>▶ Bắt đầu</button>}
    </div>
  ) : b.type !== 'text' && b.type !== 'code' ? (
                // Ảnh, video lấy phần chỗ còn trống; chữ và code không bị ép nhỏ
                <div key={b.id} {...mark(b)} className={cn('block-item min-w-0', onSelect && '[&_*]:pointer-events-none', free ? 'size-full' : b.type === 'audio' ? 'shrink-0' : layout === 'columns' ? 'aspect-video' : 'min-h-[14cqw] min-w-0 flex-[1_1_0]', b.type !== 'audio' && '[&>*]:size-full')} style={boxCss(b.style)}>
                  {thumbnail ? <div className="grid place-items-center rounded border border-current opacity-60">▦</div> : <MediaView block={b} />}
                </div>
              ) : b.type === 'code'
            ? <pre key={b.id} {...mark(b)} className="block-item min-w-0 shrink-0 whitespace-pre-wrap break-words rounded-lg border-l-4 bg-[#0d1020] p-[0.8em] text-left text-[#eef0ff]"
                style={{ borderColor: theme.colors.accent, fontFamily: FONTS[theme.typography.code], ...styleCss(b.style, 0.85) }}>{text(b)}</pre>
            : <p key={b.id} {...mark(b)} className="block-item min-w-0 shrink-0 whitespace-pre-wrap break-words" style={styleCss(b.style)}>{text(b)}</p>

  const place = (b: Block) => {
    const f = parseFrame(b.frame) ?? DEFAULT_FRAME
    const sized = b.type === 'image' || b.type === 'video'
    return (
      <div key={b.id} data-block={b.id} className="absolute flex flex-col" style={{ left: `${f.x}%`, top: `${f.y}%`, width: `${f.w}%`, height: sized ? `${f.h}%` : undefined, fontSize: `${(f.fs ?? BASE_FONT) / BASE_FONT}em` }}>
        {renderBlock(b)}
      </div>
    )
  }

  return (
    <div onClick={(e) => !(e.target as HTMLElement).closest('a, button, video, audio, iframe') && onClick?.()} className={cn('relative isolate aspect-video', className)} style={{ containerType: 'inline-size' }}>
      {!bare && <Backdrop theme={theme} />}
      <div className="size-full p-[2.5cqw]">
        <div ref={ref} data-stage className={cn('size-full [scrollbar-width:none]', free ? 'relative overflow-hidden' : ['overflow-auto', (LAYOUTS[layout] ?? LAYOUTS.default).className])}
          style={{
            ...frameCss(theme), ...((plain || thumbnail) && { backdropFilter: undefined, boxShadow: undefined }), color: theme.colors.text, fontFamily: FONTS[theme.typography.body], lineHeight: theme.typography.lineHeight,
            padding: `${theme.layout.padding}cqw`, gap: `${theme.layout.gap}cqw`, textAlign: layout === 'center' ? 'center' : theme.layout.align,
          }}>
          {free ? blocks.map(place) : (layout === 'columns' ? blocks.map((b) => [b]) : groupVisual(blocks)).map((row) => row.length === 1 ? renderBlock(row[0]) : (
            <div key={row[0].id} className="flex min-h-[14cqw] min-w-0 flex-[1_1_0] gap-[inherit]">{row.map(renderBlock)}</div>
          ))}
        </div>
      </div>
    </div>
  )
}
