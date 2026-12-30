import type { SaverStore } from '@/features/lesson-builder/utils/useSavers'
import { writeOverrides, type LevelTable } from '../services'
import { stable, type Overrides } from './overrides'
import type { Level } from './theme'

/** Cấp theme kèm giá trị đang chỉnh (chưa chắc đã lưu) */
export function liveLevel(store: SaverStore, table: LevelTable, id: string, row: Level & { updated_at: string }) {
  const saver = store.custom(`${table}:${id}`, { text: stable(row.theme_overrides), version: row.updated_at }, (text, base) => writeOverrides(table, id, text, base))
  return { theme_id: row.theme_id, background_asset_id: row.background_asset_id, theme_overrides: JSON.parse(saver.text) as Overrides, saver }
}
