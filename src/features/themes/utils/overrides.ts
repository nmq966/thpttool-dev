export type Overrides = Record<string, unknown>

/** JSON thứ tự khóa cố định: jsonb trên server có thể đổi thứ tự khóa */
export function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object')
    return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(',')}}`
  return JSON.stringify(value)
}

export const setValue = (o: Overrides, group: string, key: string, value: unknown): Overrides =>
  ({ ...o, [group]: { ...(o[group] as Overrides), [key]: value } })

/** Bỏ một thuộc tính; không truyền key thì bỏ cả nhóm */
export function unset(o: Overrides, group: string, key?: string): Overrides {
  const next = { ...o }
  const rest = { ...(next[group] as Overrides) }
  if (key) delete rest[key]
  if (!key || Object.keys(rest).length === 0) delete next[group]
  else next[group] = rest
  return next
}
