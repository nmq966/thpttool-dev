import type { Frames } from './frame'

export interface BlockRow { slide_id: string; type: string; position: number; content: object; style?: unknown; frame?: unknown; asset_id?: string | null }
/** Mỗi bước chỉ là dữ liệu nên lưu được qua lần tải lại trang */
export type Step = { group?: string } & (
  | { kind: 'frames'; slide: string; before: Frames; after: Frames; layout?: [before: string, after: string] }
  | { kind: 'text' | 'style'; slide: string; block: string; before: string; after: string }
  | { kind: 'layout'; slide: string; before: string; after: string }
  | { kind: 'order'; slide: string; before: string[]; after: string[] }
  | { kind: 'add' | 'remove'; id: string; row: BlockRow }
)
type Store = Pick<Storage, 'getItem' | 'setItem'>

const LIMIT = 50
const MERGE_MS = 800

function merge(a: Step, b: Step): Step {
  if (a.kind === 'frames' && b.kind === 'frames') return { ...b, before: { ...b.before, ...a.before }, after: { ...a.after, ...b.after } }
  return { ...b, before: (a as { before: string }).before } as Step
}

/** Hoàn tác theo từng bài, giữ trong trình duyệt. Các bước cùng group liên tiếp (bấm mũi tên) gộp làm một. */
export class History {
  private done: Step[] = []
  private undone: Step[] = []
  private aliases: Record<string, string> = {}
  private last = 0

  constructor(private key?: string, private now: () => number = Date.now, private storage: () => Store = () => localStorage) {
    if (!key) return
    try {
      const saved = JSON.parse(this.storage().getItem(key) ?? 'null') as { done: Step[]; undone: Step[]; aliases: Record<string, string> } | null
      if (Array.isArray(saved?.done) && Array.isArray(saved.undone)) {
        this.done = saved.done
        this.undone = saved.undone
        this.aliases = saved.aliases ?? {}
      }
    } catch { /* trình duyệt chặn lưu hoặc dữ liệu hỏng: bắt đầu lịch sử mới */ }
  }

  get canUndo() { return this.done.length > 0 }
  get canRedo() { return this.undone.length > 0 }

  save() {
    if (!this.key) return
    try { this.storage().setItem(this.key, JSON.stringify({ done: this.done, undone: this.undone, aliases: this.aliases })) } catch { /* hết chỗ hoặc bị chặn */ }
  }

  push(step: Step) {
    const previous = this.done.at(-1)
    const time = this.now()
    if (step.group && previous?.group === step.group && time - this.last < MERGE_MS) this.done[this.done.length - 1] = merge(previous, step)
    else this.done.push(step)
    if (this.done.length > LIMIT) this.done.shift()
    this.last = time
    this.undone = []
    this.save()
  }

  undo() { return this.shift(this.done, this.undone) }
  redo() { return this.shift(this.undone, this.done) }
  private shift(from: Step[], to: Step[]) {
    const step = from.pop()
    if (!step) return
    this.last = 0
    to.push(step)
    this.save()
    return step
  }

  /** Khôi phục block đã xóa sẽ sinh id mới: các bước cũ phải trỏ sang id đó */
  rename(from: string, to: string) { this.aliases[from] = to; this.save() }
  resolve(id: string): string { return this.aliases[id] ? this.resolve(this.aliases[id]) : id }

  clear() { this.done = []; this.undone = []; this.aliases = {}; this.save() }
}
