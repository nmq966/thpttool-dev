import { useEffect, type KeyboardEvent } from 'react'
import { cn } from '@/lib/utils/cn'
import type { Block } from '../services/builder'
import type { SaverStore } from '../utils/useSavers'

export function BlockEditor({ block, store }: { block: Block; store: SaverStore }) {
  const saver = store.get(block)
  const code = block.type === 'code'
  useEffect(() => { saver.sync({ text: block.content.text ?? '', version: block.updated_at }) }, [saver, block])

  function indent(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (!code || e.key !== 'Tab' || e.shiftKey) return
    e.preventDefault()
    const el = e.currentTarget
    el.setRangeText('    ', el.selectionStart, el.selectionEnd, 'end')
    saver.change(el.value)
  }

  return (
    <>
      <textarea
        className={cn('field-sizing-content min-h-28 w-full rounded-lg border border-line bg-bg p-3', code && 'font-mono text-sm whitespace-pre')}
        aria-label={code ? 'Mã nguồn' : 'Văn bản'} spellCheck={!code} value={saver.text} onKeyDown={indent}
        onChange={(e) => saver.change(e.target.value)}
      />
      {saver.status === 'conflict' && <p role="alert" className="text-sm">⚠ Nội dung đã được sửa ở nơi khác. Chép lại phần bạn vừa gõ rồi tải lại trang.</p>}
    </>
  )
}
