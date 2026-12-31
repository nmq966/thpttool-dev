import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const TEACHER = '00000000-0000-0000-0000-000000000001'
const db = new PGlite()
type Json = Record<string, never>

async function call<T = Json>(role: 'anon' | 'authenticated', sql: string, params: unknown[] = []) {
  await db.exec(`set role ${role}; set request.jwt.claims = '${role === 'anon' ? '{}' : JSON.stringify({ sub: TEACHER })}'`)
  try { return (await db.query<{ r: T }>(sql, params)).rows[0]?.r } finally { await db.exec('reset role') }
}
const join = (code: string, name: string) => call<{ token: string }>('anon', 'select public.join_session($1, $2) r', [code, name])
const state = (token: string) => call<Record<string, unknown>>('anon', 'select public.get_session_state($1) r', [token])
const answer = (token: string, a: number) => call<boolean>('anon', 'select public.submit_answer($1, 0, $2) r', [token, a])
const control = (id: string, action: string) => call('authenticated', 'select public.control_session($1, $2) r', [id, action])

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select (nullif(current_setting('request.jwt.claims', true), '')::json->>'sub')::uuid $$;
    grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (bucket_id text, name text);
    insert into auth.users values ('${TEACHER}');`)
  const dir = new URL('../migrations/', import.meta.url)
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  await db.exec(`insert into private.teacher values ('${TEACHER}')`)
}, 30_000)

describe('phiên hoạt động', () => {
  it('luồng đầy đủ, không lộ đáp án, server chấm điểm', async () => {
    const snapshot = { title: 'T', questions: [{ type: 'mcq', prompt: 'P', options: ['a', 'b'], correct: 1, seconds: 20 }] }
    const id = await call<string>('authenticated', 'select public.create_session($1) r', [snapshot])
    const code = await call<string>('authenticated', 'select code r from public.activity_sessions where id = $1', [id])

    await expect(join('x', 'An')).rejects.toThrow('Mã phòng')
    const { token } = await join(code, 'An')
    await expect(join(code, 'an')).rejects.toThrow('đã có người')
    await expect(join(code, 'a')).rejects.toThrow('2 đến 20')
    expect((await state(token)).question).toBeNull()
    expect(await answer(token, 1)).toBe(false)

    await control(id, 'start')
    await expect(join(code, 'Trễ')).rejects.toThrow('đã bắt đầu')
    expect((await state(token)).question).toEqual({ prompt: 'P', options: ['a', 'b'] })
    expect(await answer(token, 5)).toBe(false)
    expect(await answer(token, 1)).toBe(true)
    await answer(token, 0)
    const { rows } = await db.query<{ answer: number; score: number }>('select answer, score from public.participant_responses')
    expect(rows).toHaveLength(1)
    expect(rows[0].answer).toBe(1)
    expect(rows[0].score).toBeGreaterThan(900)

    for (const t of ['activity_sessions', 'session_participants', 'participant_responses'])
      await expect(call('anon', `select * from public.${t}`)).rejects.toThrow('permission denied')
    await expect(call('anon', 'select public.control_session($1, $2) r', [id, 'end'])).rejects.toThrow('permission denied')
    await control(id, 'end')
    await expect(join(code, 'Bình')).rejects.toThrow('Mã phòng')
  })

  it('tối đa 50 người', async () => {
    const snapshot = { questions: [{ type: 'poll', prompt: 'P', options: ['a', 'b'], correct: null, seconds: 10 }] }
    const id = await call<string>('authenticated', 'select public.create_session($1) r', [snapshot])
    const code = await call<string>('authenticated', 'select code r from public.activity_sessions where id = $1', [id])
    for (let i = 0; i < 50; i++) await join(code, `hs${i}`)
    await expect(join(code, 'thừa')).rejects.toThrow('đầy')
  }, 30_000)
})

describe('bỏ qua câu', () => {
  it('không tính điểm câu bị bỏ, sang câu kế rồi kết thúc', async () => {
    const q = { type: 'mcq', prompt: 'P', options: ['a', 'b'], correct: 0, seconds: 20 }
    const id = await call<string>('authenticated', 'select public.create_session($1) r', [{ questions: [q, q] }])
    const code = await call<string>('authenticated', 'select code r from public.activity_sessions where id = $1', [id])
    const { token } = await join(code, 'An')
    await control(id, 'start')
    await answer(token, 0)
    expect(await control(id, 'skip')).toMatchObject({ status: 'open', index: 1 })
    expect((await db.query(`select 1 from public.participant_responses where session_id = '${id}'`)).rows).toHaveLength(0)
    expect(await control(id, 'skip')).toMatchObject({ status: 'ended' })
  })
})
