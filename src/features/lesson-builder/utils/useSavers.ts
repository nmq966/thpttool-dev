import { useEffect, useState, useSyncExternalStore } from 'react'
import { writeBlock, type Block } from '../services/builder'
import { Saver, type Snapshot } from './saver'

function createStore() {
  const map = new Map<string, Saver>()
  const listeners = new Set<() => void>()
  let tick = 0
  const notify = () => { tick++; listeners.forEach((l) => l()) }
  const custom = (key: string, initial: Snapshot, write: (text: string, base: Snapshot) => Promise<string>) => {
    let saver = map.get(key)
    if (!saver) {
      saver = new Saver(initial, write, notify)
      map.set(key, saver)
    }
    return saver
  }
  return {
    custom,
    get(block: Block) {
      let saver = map.get(block.id)
      if (!saver) {
        saver = new Saver({ text: block.content.text ?? '', version: block.updated_at }, (t, b) => writeBlock(block.id, t, b), notify)
        map.set(block.id, saver)
      }
      return saver
    },
    all: () => [...map.values()],
    drop(id: string) { map.get(id)?.dispose(); map.delete(id); notify() },
    flush: async () => { await Promise.all([...map.values()].map((s) => s.flush())) },
    subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } },
    version: () => tick,
  }
}
export type SaverStore = ReturnType<typeof createStore>

export function useSavers() {
  const [store] = useState(createStore)
  useSyncExternalStore(store.subscribe, store.version)
  useEffect(() => () => { void store.flush() }, [store])
  return store
}
