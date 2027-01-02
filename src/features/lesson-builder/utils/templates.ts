import { BASE_FONT, type Frame } from './frame'

export type TemplateId = 'stack' | 'center' | 'columns' | 'media'
export const TEMPLATES: Record<TemplateId, { name: string; layout: 'default' | 'center' }> = {
  stack: { name: 'Xếp dọc', layout: 'default' },
  center: { name: 'Giữa slide', layout: 'center' },
  columns: { name: 'Chia cột', layout: 'default' },
  media: { name: 'Chữ + hình', layout: 'default' },
}
export interface Item { id: string; type: string; frame: Frame }

const PAD = 5
const GAP = 3
const isMedia = (type: string) => type === 'image' || type === 'video'
const round = (v: number) => Math.round(v * 100) / 100

/** Xếp một cột. Chữ, code cao theo nội dung (ước lượng lại khi hẹp hơn); ảnh, video chia phần còn lại. */
function column(items: Item[], x: number, w: number, middle = false): Record<string, Frame> {
  const heights = items.map((i) => (isMedia(i.type) ? 0 : i.frame.h * Math.max(1, i.frame.w / w)))
  const media = items.filter((i) => isMedia(i.type)).length
  const free = 100 - PAD * 2 - GAP * Math.max(0, items.length - 1) - heights.reduce((a, b) => a + b, 0)
  const share = media ? Math.max(15, free / media) : 0
  const total = heights.reduce((a, h) => a + (h || share), 0) + GAP * Math.max(0, items.length - 1)
  let y = middle ? Math.max(PAD, (100 - total) / 2) : PAD
  return Object.fromEntries(items.map((item, i) => {
    const h = heights[i] || share
    const frame = { ...item.frame, x: round(x), y: round(Math.min(y, 95)), w: round(w), h: round(Math.min(h, 100)) }
    y += h + GAP
    return [item.id, frame]
  }))
}

export function arrange(template: TemplateId, items: Item[]): Record<string, Frame> {
  const full = 100 - PAD * 2
  if (template === 'stack') return column(items, PAD, full)
  if (template === 'center') return column(items, 10, 80, true)
  if (template === 'media') {
    const visual = items.filter((i) => isMedia(i.type))
    const text = items.filter((i) => !isMedia(i.type))
    if (!visual.length || !text.length) return column(items, PAD, full)
    const w = (full - GAP) / 2
    return { ...column(text, PAD, w, true), ...column(visual, PAD + w + GAP, w, true) }
  }
  const count = Math.min(3, Math.max(1, items.length))
  const w = (full - GAP * (count - 1)) / count
  return Object.assign({}, ...Array.from({ length: count }, (_, c) => column(items.filter((_, i) => i % count === c), PAD + c * (w + GAP), w)))
}

const SIZES: Record<string, [w: number, h: number]> = { text: [88, 10], code: [88, 18], image: [50, 50], video: [60, 60], audio: [50, 10], activity: [60, 30] }

/** Chỗ cho block mới: ngay dưới block thấp nhất, hết chỗ thì đặt giữa slide. */
export function newFrame(type: string, existing: Frame[]): Frame {
  const [w, h] = SIZES[type] ?? SIZES.text
  const below = existing.length ? Math.max(...existing.map((f) => f.y + f.h)) + GAP : PAD
  const y = below + h <= 100 - PAD ? below : (100 - h) / 2
  return { x: round((100 - w) / 2), y: round(y), w, h, fs: BASE_FONT }
}
