export interface Step { undo: () => void; redo: () => void; group?: string }

const LIMIT = 50
const MERGE_MS = 800

/** Hoàn tác trong phiên soạn hiện tại. Các bước cùng group liên tiếp (bấm mũi tên) gộp làm một. */
export class History {
  private done: Step[] = []
  private undone: Step[] = []
  private last = 0
  private aliases = new Map<string, string>()

  constructor(private now: () => number = Date.now) {}

  get canUndo() { return this.done.length > 0 }
  get canRedo() { return this.undone.length > 0 }

  push(step: Step) {
    const previous = this.done.at(-1)
    const time = this.now()
    if (step.group && previous?.group === step.group && time - this.last < MERGE_MS) previous.redo = step.redo
    else this.done.push({ ...step })
    if (this.done.length > LIMIT) this.done.shift()
    this.last = time
    this.undone = []
  }

  undo() {
    const step = this.done.pop()
    if (!step) return
    this.last = 0
    this.undone.push(step)
    step.undo()
  }

  redo() {
    const step = this.undone.pop()
    if (!step) return
    this.last = 0
    this.done.push(step)
    step.redo()
  }

  /** Khôi phục block đã xóa sẽ sinh id mới: các bước cũ phải trỏ sang id đó */
  rename(from: string, to: string) { this.aliases.set(from, to) }
  resolve(id: string): string {
    const next = this.aliases.get(id)
    return next ? this.resolve(next) : id
  }

  clear() { this.done = []; this.undone = []; this.aliases.clear() }
}
