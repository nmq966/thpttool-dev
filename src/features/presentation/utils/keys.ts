export type Action = 'next' | 'prev' | 'first' | 'last' | 'fullscreen' | 'outline' | 'toolbar'

const KEYS: Record<string, Action> = {
  ArrowRight: 'next', PageDown: 'next', ' ': 'next', ArrowLeft: 'prev', PageUp: 'prev',
  Home: 'first', End: 'last', f: 'fullscreen', m: 'outline', t: 'toolbar',
}
export const keyToAction = (key: string): Action | undefined => KEYS[key.length === 1 ? key.toLowerCase() : key]

export function step(index: number, action: Action, count: number) {
  const target = { next: index + 1, prev: index - 1, first: 0, last: count - 1 }[action as 'next'] ?? index
  return Math.max(0, Math.min(target, count - 1))
}
