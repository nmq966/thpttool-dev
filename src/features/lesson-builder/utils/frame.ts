/** Vị trí block tự do: x, y, w, h theo % khung slide; fs là cỡ chữ theo % bề rộng khung. */
export interface Frame { x: number; y: number; w: number; h: number; fs?: number; locked?: boolean }
export type Frames = Record<string, Frame | null>
export type Handle = 'move' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se'

export const BASE_FONT = 2.6
export const DEFAULT_FRAME: Frame = { x: 10, y: 35, w: 80, h: 30 }
const SNAP = 1
const MIN = 5

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const round = (v: number) => Math.round(v * 100) / 100

/** Chỉ nhận số hợp lệ; dữ liệu sai coi như chưa đặt vị trí */
export function parseFrame(input: unknown): Frame | null {
  const f = input as Record<string, unknown> | null | undefined
  if (!f || typeof f !== 'object' || !['x', 'y', 'w', 'h'].every((k) => Number.isFinite(f[k]))) return null
  const { x, y, w, h, fs, locked } = f as unknown as Frame
  return { x: clamp(x, 0, 100), y: clamp(y, 0, 100), w: clamp(w, MIN, 100), h: clamp(h, 1, 100), ...(Number.isFinite(fs) && { fs: clamp(fs!, 0.8, 20) }), ...(locked === true && { locked }) }
}

/** Độ lệch nhỏ nhất để một trong các mép trùng một đường căn */
function nearest(edges: number[], lines: number[]) {
  let best: { delta: number; line: number } | undefined
  for (const edge of edges) for (const line of lines) {
    const delta = line - edge
    if (Math.abs(delta) <= SNAP && (!best || Math.abs(delta) < Math.abs(best.delta))) best = { delta, line }
  }
  return best
}

/** Kéo hoặc đổi cỡ một block. dx, dy theo % khung. scale: kéo góc thì phóng cả chữ. */
export function drag(start: Frame, handle: Handle, dx: number, dy: number, others: Frame[], { snap = true, scale = false } = {}) {
  const xLines = [0, 50, 100, ...others.flatMap((o) => [o.x, o.x + o.w / 2, o.x + o.w])]
  const yLines = [0, 50, 100, ...others.flatMap((o) => [o.y, o.y + o.h / 2, o.y + o.h])]
  const guides: { x?: number; y?: number } = {}
  const snapTo = (axis: 'x' | 'y', edges: number[]) => {
    const hit = snap ? nearest(edges, axis === 'x' ? xLines : yLines) : undefined
    if (hit) guides[axis] = hit.line
    return hit?.delta ?? 0
  }
  let { x, y, w, h, fs } = start

  if (handle === 'move') {
    x += dx
    y += dy
    x += snapTo('x', [x, x + w / 2, x + w])
    y += snapTo('y', [y, y + h / 2, y + h])
    x = clamp(x, 0, Math.max(0, 100 - w))
    y = clamp(y, 0, Math.max(0, 100 - h))
  } else {
    const west = handle.includes('w')
    const north = handle.includes('n')
    const right = start.x + start.w
    const bottom = start.y + start.h
    let edge = (west ? start.x : right) + dx
    edge = clamp(edge + snapTo('x', [edge]), 0, 100)
    w = clamp(west ? right - edge : edge - start.x, MIN, west ? right : 100 - start.x)
    x = west ? right - w : start.x
    if (scale) {
      const ratio = clamp(w / start.w, 0.3, 4)
      fs = clamp((start.fs ?? BASE_FONT) * ratio, 0.8, 20)
      h = start.h * ratio
      if (north) y = Math.max(0, bottom - h)
    } else if (handle.length === 2) {
      let line = (north ? start.y : bottom) + dy
      line = clamp(line + snapTo('y', [line]), 0, 100)
      h = clamp(north ? bottom - line : line - start.y, MIN, north ? bottom : 100 - start.y)
      y = north ? bottom - h : start.y
    }
  }
  const frame: Frame = { x: round(x), y: round(y), w: round(w), h: round(h), ...(fs !== undefined && { fs: round(fs) }) }
  return { frame, guides }
}
