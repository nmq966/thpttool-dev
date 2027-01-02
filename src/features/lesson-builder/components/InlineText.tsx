import { useEffect, useRef, type KeyboardEvent } from 'react'

export interface TextEdit { id: string; onChange: (text: string) => void; onDone: () => void }

/** Ô gõ nằm chồng lên một bản sao ẩn của chữ, nên cao đúng bằng nội dung trên slide. */
export function InlineText({ value, code, onChange, onDone }: { value: string; code: boolean } & Omit<TextEdit, 'id'>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.focus({ preventScroll: true })
    el.setSelectionRange(el.value.length, el.value.length)
  }, [])

  function keys(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Escape') return e.currentTarget.blur()
    if (!code || e.key !== 'Tab' || e.shiftKey) return
    e.preventDefault()
    const el = e.currentTarget
    el.setRangeText('    ', el.selectionStart, el.selectionEnd, 'end')
    onChange(el.value)
  }

  return (
    <span className="grid">
      <span aria-hidden className="invisible min-w-0 whitespace-pre-wrap break-words [grid-area:1/1]">{(value || 'Nhập nội dung') + '\u200b'}</span>
      <textarea ref={ref} rows={1} spellCheck={!code} aria-label={code ? 'Mã nguồn' : 'Văn bản'} placeholder="Nhập nội dung"
        className="w-full min-w-0 resize-none select-text overflow-hidden whitespace-pre-wrap break-words bg-transparent p-0 outline-none [grid-area:1/1] [text-align:inherit]"
        value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={keys} onBlur={onDone} />
    </span>
  )
}
