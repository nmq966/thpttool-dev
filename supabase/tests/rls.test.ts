import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const sql = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const TEACHER = '00000000-0000-0000-0000-000000000001'
const OTHER = '00000000-0000-0000-0000-000000000002'
const TABLES = ['textbook_series', 'curriculum_topics', 'lessons', 'lesson_sections', 'lesson_slides', 'lesson_blocks']
const db = new PGlite()

async function as(role: 'anon' | 'authenticated', claims: object, query: string) {
  await db.exec(`set role ${role}; set request.jwt.claims = '${JSON.stringify(claims)}'`)
  try { return await db.query(query) } finally { await db.exec('reset role') }
}
const teacher = (q: string) => as('authenticated', { sub: TEACHER }, q)

beforeAll(async () => {
  // Giả lập phần Supabase có sẵn, kể cả quyền mặc định rộng trên schema public
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select (nullif(current_setting('request.jwt.claims', true), '')::json->>'sub')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    insert into auth.users values ('${TEACHER}'), ('${OTHER}');`)
  await db.exec(sql('migrations/202612290001_lessons.sql'))
  await db.exec(`insert into private.teacher values ('${TEACHER}')`)
  await db.exec(sql('seed_sample.sql'))
}, 30_000)

describe('quyền truy cập', () => {
  it.each(TABLES)('anon (chưa đăng nhập, học sinh qua mã) bị từ chối: %s', async (t) => {
    for (const q of [`select * from public.${t}`, `delete from public.${t}`, `truncate public.${t} cascade`])
      await expect(as('anon', {}, q)).rejects.toThrow('permission denied')
  })

  it.each([
    ['tài khoản lạ', { sub: OTHER }],
    ['phiên học sinh ẩn danh', { sub: OTHER, is_anonymous: true }],
  ])('%s không đọc, ghi, xóa được', async (_, claims) => {
    expect((await as('authenticated', claims, 'select * from public.textbook_series')).rows).toHaveLength(0)
    await expect(as('authenticated', claims, "insert into public.textbook_series (name) values ('x')")).rejects.toThrow('row-level security')
    expect((await as('authenticated', claims, 'delete from public.textbook_series')).affectedRows).toBe(0)
  })

  it('giáo viên đọc và ghi được', async () => {
    await teacher("insert into public.textbook_series (name) values ('Bộ riêng')")
    expect((await teacher('select * from public.textbook_series')).rows).toHaveLength(2)
  })

  it('không ai qua API đổi được is_sample hay đọc private.teacher', async () => {
    await expect(teacher("insert into public.textbook_series (name, is_sample) values ('x', true)")).rejects.toThrow('permission denied')
    await expect(teacher('update public.textbook_series set is_sample = false')).rejects.toThrow('permission denied')
    await expect(teacher('select * from private.teacher')).rejects.toThrow('permission denied')
  })

  it('script dọn giữ dữ liệu mẫu đang được dùng', async () => {
    await db.exec(`
      insert into public.curriculum_topics (series_id, grade, title, is_sample)
        select id, 10, v, true from public.textbook_series, (values ('dùng'), ('thừa')) x(v) where is_sample;
      insert into public.lessons (topic_id, number, title)
        select id, 1, 'Bài' from public.curriculum_topics where title = 'dùng';`)
    await db.exec(sql('cleanup_sample.sql'))
    expect((await db.query('select title from public.curriculum_topics')).rows).toEqual([{ title: 'dùng' }])
    expect((await db.query('select * from public.textbook_series where is_sample')).rows).toHaveLength(1)
  })
})
