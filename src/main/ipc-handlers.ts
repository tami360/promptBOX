import { ipcMain, dialog, app, shell } from 'electron'
import { join, extname, basename } from 'path'
import { copyFileSync, statSync, mkdirSync, unlinkSync } from 'fs'
import { randomUUID } from 'crypto'
import {
  dbListPrompts,
  dbGetPrompt,
  dbCreatePrompt,
  dbUpdatePrompt,
  dbDeletePrompt,
  dbListAllTags,
  dbListAllModels,
  dbExportJSON,
  dbCreateAttachment,
  dbListAttachments,
  dbDeleteAttachment,
  type PromptFilters,
  type CreatePromptInput,
} from './database'
import { normalizeUrl } from './url-normalizer'

// Allowed hostnames for shell.openExternal
const ALLOWED_OPEN_HOSTS = new Set([
  'www.youtube.com', 'youtube.com', 'youtu.be',
  'x.com', 'twitter.com', 'www.twitter.com',
  'www.tiktok.com', 'tiktok.com',
  'www.instagram.com', 'instagram.com',
])

// Allowed media extensions
const ALLOWED_IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif'])
const ALLOWED_VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'avi', 'mkv'])
const ALLOWED_MEDIA_EXTS = new Set([...ALLOWED_IMAGE_EXTS, ...ALLOWED_VIDEO_EXTS])

const MIME_MAP: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif',
  webp: 'image/webp', avif: 'image/avif',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
  avi: 'video/x-msvideo', mkv: 'video/x-matroska',
}

function validateId(id: unknown): number {
  if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0) {
    throw new Error('Invalid ID')
  }
  return id
}

function safeFilename(filename: string): boolean {
  // Only allow UUID-style names with single extension - no path traversal
  return /^[a-f0-9\-]{36}\.[a-z0-9]{2,5}$/.test(filename)
}

export function setupIpcHandlers(): void {

  // ---- DB: Prompts ----

  ipcMain.handle('db:list-prompts', (_e, filters: PromptFilters) => {
    return dbListPrompts(filters ?? {})
  })

  ipcMain.handle('db:get-prompt', (_e, id: unknown) => {
    const pid = validateId(id)
    const row = dbGetPrompt(pid)
    if (!row) return null
    return { ...row, attachments: dbListAttachments(pid) }
  })

  ipcMain.handle('db:create-prompt', (_e, input: CreatePromptInput) => {
    if (!input || typeof input.title !== 'string') throw new Error('title is required')
    // Auto-normalize URL if provided
    if (input.ref_url) {
      const norm = normalizeUrl(input.ref_url)
      input.normalized_url = norm.normalized
      input.sns_type = norm.snsType
    }
    const row = dbCreatePrompt(input)
    return { ...row, attachments: [] }
  })

  ipcMain.handle('db:update-prompt', (_e, id: unknown, input: Partial<CreatePromptInput & { is_archived?: boolean }>) => {
    const pid = validateId(id)
    if (input.ref_url !== undefined) {
      const norm = normalizeUrl(input.ref_url)
      input.normalized_url = norm.normalized
      input.sns_type = norm.snsType
    }
    const row = dbUpdatePrompt(pid, input)
    if (!row) return null
    return { ...row, attachments: dbListAttachments(pid) }
  })

  ipcMain.handle('db:delete-prompt', (_e, id: unknown) => {
    const pid = validateId(id)
    // Delete media files
    const attachments = dbListAttachments(pid)
    const mediaDir = join(app.getPath('userData'), 'media')
    for (const att of attachments) {
      if (safeFilename(att.filename)) {
        try { unlinkSync(join(mediaDir, att.filename)) } catch {}
      }
    }
    return dbDeletePrompt(pid)
  })

  ipcMain.handle('db:archive-prompt', (_e, id: unknown) => {
    const pid = validateId(id)
    return dbUpdatePrompt(pid, { is_archived: true })
  })

  ipcMain.handle('db:restore-prompt', (_e, id: unknown) => {
    const pid = validateId(id)
    return dbUpdatePrompt(pid, { is_archived: false })
  })

  ipcMain.handle('db:list-tags', () => dbListAllTags())

  ipcMain.handle('db:list-models', () => dbListAllModels())

  ipcMain.handle('db:export-json', async (_e, filters: PromptFilters) => {
    const json = dbExportJSON(filters ?? {})
    const { filePath, canceled } = await dialog.showSaveDialog({
      title: 'JSONエクスポート',
      defaultPath: `prompt-vault-export-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }],
    })
    if (canceled || !filePath) return { success: false }
    const { writeFileSync } = await import('fs')
    writeFileSync(filePath, json, 'utf-8')
    return { success: true, path: filePath }
  })

  // ---- URL normalization ----

  ipcMain.handle('url:normalize', (_e, url: unknown) => {
    if (typeof url !== 'string') throw new Error('url must be a string')
    return normalizeUrl(url)
  })

  // ---- Media ----

  ipcMain.handle('media:attach-file', async (_e, promptId: unknown) => {
    const pid = validateId(promptId)

    const { filePaths, canceled } = await dialog.showOpenDialog({
      title: '画像/動画を添付',
      properties: ['openFile'],
      filters: [
        { name: '画像', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif'] },
        { name: '動画', extensions: ['mp4', 'webm', 'mov', 'avi', 'mkv'] },
        { name: '全て', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'mp4', 'webm', 'mov', 'avi', 'mkv'] },
      ],
    })
    if (canceled || !filePaths[0]) return null

    const srcPath = filePaths[0]
    const ext = extname(srcPath).toLowerCase().replace('.', '')

    if (!ALLOWED_MEDIA_EXTS.has(ext)) {
      throw new Error(`Unsupported file type: ${ext}`)
    }

    const filename = `${randomUUID()}.${ext}`
    const mediaDir = join(app.getPath('userData'), 'media')
    mkdirSync(mediaDir, { recursive: true })

    copyFileSync(srcPath, join(mediaDir, filename))
    const stat = statSync(join(mediaDir, filename))
    const mediaType = ALLOWED_IMAGE_EXTS.has(ext) ? 'image' : 'video'

    return dbCreateAttachment({
      prompt_id: pid,
      filename,
      original_name: basename(srcPath),
      media_type: mediaType,
      mime_type: MIME_MAP[ext] ?? 'application/octet-stream',
      file_size: stat.size,
    })
  })

  ipcMain.handle('media:list-attachments', (_e, promptId: unknown) => {
    const pid = validateId(promptId)
    return dbListAttachments(pid)
  })

  ipcMain.handle('media:delete-attachment', (_e, id: unknown) => {
    const aid = validateId(id)
    const filename = dbDeleteAttachment(aid)
    if (filename && safeFilename(filename)) {
      try {
        unlinkSync(join(app.getPath('userData'), 'media', filename))
      } catch {}
    }
    return { success: true }
  })

  // ---- Shell ----

  ipcMain.handle('shell:open-external', async (_e, url: unknown) => {
    if (typeof url !== 'string') throw new Error('url must be a string')
    try {
      const u = new URL(url)
      if (!['https:', 'http:'].includes(u.protocol)) throw new Error('Protocol not allowed')
      if (!ALLOWED_OPEN_HOSTS.has(u.hostname)) throw new Error(`Host not allowed: ${u.hostname}`)
      await shell.openExternal(url)
      return { success: true }
    } catch (err) {
      return { success: false, error: (err as Error).message }
    }
  })
}
