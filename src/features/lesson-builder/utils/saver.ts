export type SaveStatus = 'saved' | 'pending' | 'saving' | 'error' | 'conflict'
export class ConflictError extends Error {}
export interface Snapshot { text: string; version: string }

/** Auto-save một block: debounce, không ghi chồng, chỉ báo "saved" khi server xác nhận. */
export class Saver {
  text: string
  status: SaveStatus = 'saved'
  private base: Snapshot
  private timer?: ReturnType<typeof setTimeout>
  private running?: Promise<void>
  private disposed = false

  constructor(
    initial: Snapshot,
    private write: (text: string, base: Snapshot) => Promise<string>,
    private notify: () => void,
    private delay = 1000,
  ) {
    this.text = initial.text
    this.base = initial
  }

  change(text: string) {
    this.text = text
    if (this.status !== 'conflict') this.set('pending')
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.flush(), this.delay)
  }

  flush(): Promise<void> {
    clearTimeout(this.timer)
    this.running ??= this.run().finally(() => { this.running = undefined })
    return this.running
  }

  /** Nhận dữ liệu mới từ server, chỉ khi không có thay đổi chưa lưu */
  sync(next: Snapshot) {
    if (this.status !== 'saved' || Date.parse(next.version) <= Date.parse(this.base.version)) return
    this.base = next
    this.text = next.text
    this.notify()
  }

  dispose() {
    this.disposed = true
    clearTimeout(this.timer)
  }

  private async run() {
    while (!this.disposed && this.status !== 'conflict' && this.text !== this.base.text) {
      const text = this.text
      this.set('saving')
      try {
        this.base = { text, version: await this.write(text, this.base) }
      } catch (e) {
        this.set(e instanceof ConflictError ? 'conflict' : 'error')
        return
      }
    }
    if (this.status !== 'conflict') this.set('saved')
  }

  private set(status: SaveStatus) {
    this.status = status
    this.notify()
  }
}
