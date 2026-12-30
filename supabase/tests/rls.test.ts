import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { contrast, resolveTheme } from '../../src/features/themes/utils/theme'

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
  await db.exec(sql('migrations/202612290002_duplicate_lesson.sql'))
  await db.exec(`
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon, authenticated;
    grant all on storage.objects to anon, authenticated;`)
  await db.exec(sql('migrations/202612290003_media.sql'))
  await db.exec(sql('migrations/202612290004_themes.sql'))
  await db.exec(sql('migrations/202612300005_media_blocks.sql'))
  await db.exec(sql('migrations/202612300006_block_style.sql'))
  await db.exec(sql('migrations/202612300007_activities.sql'))
  await db.exec(sql('seed_themes.sql'))
  await db.exec(sql('seed_themes.sql'))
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

describe('nhân bản bài giảng', () => {
  it('bản sao độc lập, người khác không gọi được', async () => {
    const id = async (q: string) => ((await db.query(q)).rows[0] as { id: string }).id
    const lesson = await id("select id from public.lessons limit 1")
    const section = await id(`insert into public.lesson_sections (lesson_id) values ('${lesson}') returning id`)
    const slide = await id(`insert into public.lesson_slides (section_id, layout) values ('${section}', 'columns') returning id`)
    await db.exec(`insert into public.lesson_blocks (slide_id, type, content) values ('${slide}', 'text', '{"text":"gốc"}')`)
    const call = `select public.duplicate_lesson('${lesson}') as id`

    await expect(as('anon', {}, call)).rejects.toThrow('permission denied')
    await expect(as('authenticated', { sub: OTHER }, call)).rejects.toThrow('Không tìm thấy')
    const copy = ((await teacher(call)).rows[0] as { id: string }).id
    await teacher(`update public.lesson_blocks b set content = '{"text":"sửa"}' from public.lesson_slides sl, public.lesson_sections s
      where b.slide_id = sl.id and sl.section_id = s.id and s.lesson_id = '${copy}'`)

    const { rows } = await db.query(`select s.lesson_id, sl.layout, b.content->>'text' as text from public.lesson_blocks b
      join public.lesson_slides sl on sl.id = b.slide_id join public.lesson_sections s on s.id = sl.section_id`)
    expect(rows).toContainEqual({ lesson_id: lesson, layout: 'columns', text: 'gốc' })
    expect(rows).toContainEqual({ lesson_id: copy, layout: 'columns', text: 'sửa' })
  })
})

describe('thư viện tài nguyên', () => {
  const upload = "insert into storage.objects values ('media', 'a.png')"

  it('chỉ giáo viên đọc, ghi file trong bucket private', async () => {
    await teacher(upload)
    expect((await teacher('select * from storage.objects')).rows).toHaveLength(1)
    for (const role of ['anon', 'authenticated'] as const) {
      const claims = role === 'anon' ? {} : { sub: OTHER }
      expect((await as(role, claims, 'select * from storage.objects')).rows).toHaveLength(0)
      await expect(as(role, claims, upload)).rejects.toThrow('row-level security')
    }
    await expect(as('anon', {}, 'select * from public.media_assets')).rejects.toThrow('permission denied')
    expect((await db.query("select public from storage.buckets where id = 'media'")).rows).toEqual([{ public: false }])
  })

  it('xóa thư mục không làm mất tài nguyên', async () => {
    await teacher("insert into public.media_folders (name) values ('F')")
    await teacher(`insert into public.media_assets (folder_id, name, storage_path, mime_type, size_bytes)
      select id, 'a', 'a.png', 'image/png', 10 from public.media_folders`)
    await teacher('delete from public.media_folders')
    expect((await db.query('select folder_id from public.media_assets')).rows).toEqual([{ folder_id: null }])
  })
})

describe('theme', () => {
  it('theme dựng sẵn: không trùng, đủ tương phản, không sửa xóa được', async () => {
    const { rows } = await db.query<{ id: string; tokens: unknown }>('select id, tokens from public.themes')
    expect(rows).toHaveLength(6)
    for (const t of rows) expect(contrast(resolveTheme([{ theme_id: t.id, theme_overrides: {} }], rows))).toBeGreaterThanOrEqual(4.5)
    expect((await teacher("update public.themes set name = 'x'")).affectedRows).toBe(0)
    expect((await teacher('delete from public.themes')).affectedRows).toBe(0)
    await expect(teacher("insert into public.themes (name, tokens, is_builtin) values ('x', '{}', true)")).rejects.toThrow('permission denied')
    await expect(as('anon', {}, 'select * from public.themes')).rejects.toThrow('permission denied')
  })

  it('nhân bản giữ theme và tùy chỉnh', async () => {
    await db.exec(`update public.lessons set theme_id = (select id from public.themes limit 1), theme_overrides = '{"frame":{"radius":2}}' where duplicated_from_id is null`)
    const source = ((await db.query('select id from public.lessons where duplicated_from_id is null limit 1')).rows[0] as { id: string }).id
    const copy = ((await teacher(`select public.duplicate_lesson('${source}') as id`)).rows[0] as { id: string }).id
    const { rows } = await db.query(`select distinct theme_id, theme_overrides from public.lessons where id in ('${source}', '${copy}')`)
    expect(rows).toHaveLength(1)
  })
})

describe('block tài nguyên', () => {
  it('file đang dùng không xóa được, bản sao giữ tham chiếu', async () => {
    const one = async (q: string) => ((await db.query(q)).rows[0] as { id: string }).id
    const asset = await one("insert into public.media_assets (name, storage_path, mime_type, size_bytes) values ('v', 'v.mp4', 'video/mp4', 5) returning id")
    const slide = await one('select id from public.lesson_slides limit 1')
    const lesson = await one(`select s.lesson_id as id from public.lesson_sections s join public.lesson_slides sl on sl.section_id = s.id where sl.id = '${slide}'`)
    await teacher(`insert into public.lesson_blocks (slide_id, type, asset_id) values ('${slide}', 'video', '${asset}')`)
    await expect(teacher(`delete from public.media_assets where id = '${asset}'`)).rejects.toThrow('foreign key')
    await teacher(`select public.duplicate_lesson('${lesson}')`)
    expect((await db.query(`select 1 from public.lesson_blocks where asset_id = '${asset}'`)).rows).toHaveLength(2)
  })
})

describe('style block', () => {
  it('bản sao giữ style', async () => {
    await teacher(`update public.lesson_blocks set style = '{"bold":true}'`)
    const lesson = ((await db.query('select lesson_id as id from public.lesson_sections s join public.lesson_slides sl on sl.section_id = s.id join public.lesson_blocks b on b.slide_id = sl.id limit 1')).rows[0] as { id: string }).id
    const copy = ((await teacher(`select public.duplicate_lesson('${lesson}') as id`)).rows[0] as { id: string }).id
    const { rows } = await db.query(`select b.style from public.lesson_blocks b join public.lesson_slides sl on sl.id = b.slide_id join public.lesson_sections s on s.id = sl.section_id where s.lesson_id = '${copy}'`)
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => (r as { style: { bold?: boolean } }).style.bold)).toBe(true)
  })
})

describe('hoạt động', () => {
  it('đáp án chỉ giáo viên đọc được', async () => {
    await teacher(`insert into public.activities (title, config) values ('A', '{"questions":[]}')`)
    expect((await as('authenticated', { sub: OTHER }, 'select * from public.activities')).rows).toHaveLength(0)
    await expect(as('anon', {}, 'select * from public.activities')).rejects.toThrow('permission denied')
  })
})
