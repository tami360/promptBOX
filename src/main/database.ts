import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import { mkdirSync } from 'fs'

let db: Database.Database

export function getDatabase(): Database.Database {
  return db
}

const MIGRATIONS = [
  `
  CREATE TABLE IF NOT EXISTS prompts (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    title            TEXT    NOT NULL DEFAULT '',
    ref_url          TEXT    NOT NULL DEFAULT '',
    normalized_url   TEXT    NOT NULL DEFAULT '',
    sns_type         TEXT    NOT NULL DEFAULT 'other',
    prompt           TEXT    NOT NULL DEFAULT '',
    negative_prompt  TEXT    NOT NULL DEFAULT '',
    model            TEXT    NOT NULL DEFAULT '',
    tags             TEXT    NOT NULL DEFAULT '[]',
    memo             TEXT    NOT NULL DEFAULT '',
    success_reason   TEXT    NOT NULL DEFAULT '',
    failure_points   TEXT    NOT NULL DEFAULT '',
    reproduction_tips TEXT   NOT NULL DEFAULT '',
    is_favorite      INTEGER NOT NULL DEFAULT 0,
    is_archived      INTEGER NOT NULL DEFAULT 0,
    created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
    updated_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
  );
  `,
  `
  CREATE TABLE IF NOT EXISTS media_attachments (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt_id     INTEGER NOT NULL REFERENCES prompts(id) ON DELETE CASCADE,
    filename      TEXT    NOT NULL,
    original_name TEXT    NOT NULL,
    media_type    TEXT    NOT NULL,
    mime_type     TEXT    NOT NULL DEFAULT '',
    file_size     INTEGER NOT NULL DEFAULT 0,
    created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
  );
  `,
  `CREATE INDEX IF NOT EXISTS idx_prompts_model ON prompts(model);`,
  `CREATE INDEX IF NOT EXISTS idx_prompts_archived ON prompts(is_archived);`,
  `CREATE INDEX IF NOT EXISTS idx_media_prompt_id ON media_attachments(prompt_id);`,
]

export function initDatabase(): void {
  const userDataPath = app.getPath('userData')
  mkdirSync(join(userDataPath, 'media'), { recursive: true })

  db = new Database(join(userDataPath, 'prompts.db'))
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  for (const sql of MIGRATIONS) {
    db.exec(sql)
  }
}

// ---- Types ----

export interface DbPrompt {
  id: number
  title: string
  ref_url: string
  normalized_url: string
  sns_type: string
  prompt: string
  negative_prompt: string
  model: string
  tags: string        // JSON string
  memo: string
  success_reason: string
  failure_points: string
  reproduction_tips: string
  is_favorite: number
  is_archived: number
  created_at: string
  updated_at: string
}

export interface DbMedia {
  id: number
  prompt_id: number
  filename: string
  original_name: string
  media_type: string
  mime_type: string
  file_size: number
  created_at: string
}

export interface PromptFilters {
  search?: string
  tags?: string[]
  model?: string
  showArchived?: boolean
  favoritesOnly?: boolean
}

export interface CreatePromptInput {
  title: string
  ref_url?: string
  normalized_url?: string
  sns_type?: string
  prompt?: string
  negative_prompt?: string
  model?: string
  tags?: string[]
  memo?: string
  success_reason?: string
  failure_points?: string
  reproduction_tips?: string
  is_favorite?: boolean
}

// ---- Queries ----

export function dbListPrompts(filters: PromptFilters = {}): DbPrompt[] {
  let where = 'WHERE 1=1'
  const params: (string | number)[] = []

  where += filters.showArchived ? '' : ' AND is_archived = 0'
  if (filters.favoritesOnly) {
    where += ' AND is_favorite = 1'
  }
  if (filters.model) {
    where += ' AND model = ?'
    params.push(filters.model)
  }
  if (filters.search) {
    where += ' AND (title LIKE ? OR prompt LIKE ? OR memo LIKE ? OR model LIKE ?)'
    const q = `%${filters.search}%`
    params.push(q, q, q, q)
  }

  const rows = db.prepare(`SELECT * FROM prompts ${where} ORDER BY updated_at DESC`).all(...params) as DbPrompt[]

  // Tag filtering (post-query, since tags are JSON)
  if (filters.tags && filters.tags.length > 0) {
    return rows.filter(r => {
      try {
        const t: string[] = JSON.parse(r.tags)
        return filters.tags!.every(tag => t.includes(tag))
      } catch { return false }
    })
  }
  return rows
}

export function dbGetPrompt(id: number): DbPrompt | null {
  return (db.prepare('SELECT * FROM prompts WHERE id = ?').get(id) as DbPrompt) ?? null
}

export function dbCreatePrompt(input: CreatePromptInput): DbPrompt {
  const stmt = db.prepare(`
    INSERT INTO prompts
      (title, ref_url, normalized_url, sns_type, prompt, negative_prompt, model,
       tags, memo, success_reason, failure_points, reproduction_tips, is_favorite)
    VALUES
      (@title,@ref_url,@normalized_url,@sns_type,@prompt,@negative_prompt,@model,
       @tags,@memo,@success_reason,@failure_points,@reproduction_tips,@is_favorite)
  `)
  const info = stmt.run({
    title: input.title ?? '',
    ref_url: input.ref_url ?? '',
    normalized_url: input.normalized_url ?? '',
    sns_type: input.sns_type ?? 'other',
    prompt: input.prompt ?? '',
    negative_prompt: input.negative_prompt ?? '',
    model: input.model ?? '',
    tags: JSON.stringify(input.tags ?? []),
    memo: input.memo ?? '',
    success_reason: input.success_reason ?? '',
    failure_points: input.failure_points ?? '',
    reproduction_tips: input.reproduction_tips ?? '',
    is_favorite: input.is_favorite ? 1 : 0,
  })
  return dbGetPrompt(info.lastInsertRowid as number)!
}

export function dbUpdatePrompt(id: number, input: Partial<CreatePromptInput & { is_archived?: boolean }>): DbPrompt | null {
  const existing = dbGetPrompt(id)
  if (!existing) return null

  const merged = {
    title: input.title ?? existing.title,
    ref_url: input.ref_url ?? existing.ref_url,
    normalized_url: input.normalized_url ?? existing.normalized_url,
    sns_type: input.sns_type ?? existing.sns_type,
    prompt: input.prompt ?? existing.prompt,
    negative_prompt: input.negative_prompt ?? existing.negative_prompt,
    model: input.model ?? existing.model,
    tags: input.tags !== undefined ? JSON.stringify(input.tags) : existing.tags,
    memo: input.memo ?? existing.memo,
    success_reason: input.success_reason ?? existing.success_reason,
    failure_points: input.failure_points ?? existing.failure_points,
    reproduction_tips: input.reproduction_tips ?? existing.reproduction_tips,
    is_favorite: input.is_favorite !== undefined ? (input.is_favorite ? 1 : 0) : existing.is_favorite,
    is_archived: input.is_archived !== undefined ? (input.is_archived ? 1 : 0) : existing.is_archived,
  }

  db.prepare(`
    UPDATE prompts SET
      title=@title, ref_url=@ref_url, normalized_url=@normalized_url, sns_type=@sns_type,
      prompt=@prompt, negative_prompt=@negative_prompt, model=@model, tags=@tags,
      memo=@memo, success_reason=@success_reason, failure_points=@failure_points,
      reproduction_tips=@reproduction_tips, is_favorite=@is_favorite, is_archived=@is_archived,
      updated_at=strftime('%Y-%m-%dT%H:%M:%SZ','now')
    WHERE id=@id
  `).run({ ...merged, id })

  return dbGetPrompt(id)
}

export function dbDeletePrompt(id: number): boolean {
  const info = db.prepare('DELETE FROM prompts WHERE id = ?').run(id)
  return info.changes > 0
}

export function dbListAllTags(): string[] {
  const rows = db.prepare("SELECT tags FROM prompts WHERE is_archived = 0").all() as { tags: string }[]
  const set = new Set<string>()
  for (const r of rows) {
    try {
      const tags: string[] = JSON.parse(r.tags)
      tags.forEach(t => t && set.add(t))
    } catch {}
  }
  return Array.from(set).sort()
}

export function dbListAllModels(): string[] {
  const rows = db.prepare("SELECT DISTINCT model FROM prompts WHERE model != '' ORDER BY model").all() as { model: string }[]
  return rows.map(r => r.model)
}

export function dbExportJSON(filters: PromptFilters = {}): string {
  const rows = dbListPrompts({ ...filters, showArchived: true })
  const parsed = rows.map(r => ({
    ...r,
    tags: (() => { try { return JSON.parse(r.tags) } catch { return [] } })(),
    is_favorite: !!r.is_favorite,
    is_archived: !!r.is_archived,
    attachments: dbListAttachments(r.id),
  }))
  return JSON.stringify(parsed, null, 2)
}

// ---- Media ----

export function dbCreateAttachment(data: Omit<DbMedia, 'id' | 'created_at'>): DbMedia {
  const info = db.prepare(`
    INSERT INTO media_attachments (prompt_id, filename, original_name, media_type, mime_type, file_size)
    VALUES (@prompt_id, @filename, @original_name, @media_type, @mime_type, @file_size)
  `).run(data)
  return db.prepare('SELECT * FROM media_attachments WHERE id = ?').get(info.lastInsertRowid) as DbMedia
}

export function dbListAttachments(promptId: number): DbMedia[] {
  return db.prepare('SELECT * FROM media_attachments WHERE prompt_id = ? ORDER BY created_at').all(promptId) as DbMedia[]
}

export function dbDeleteAttachment(id: number): string | null {
  const row = db.prepare('SELECT filename FROM media_attachments WHERE id = ?').get(id) as { filename: string } | undefined
  if (!row) return null
  db.prepare('DELETE FROM media_attachments WHERE id = ?').run(id)
  return row.filename
}
