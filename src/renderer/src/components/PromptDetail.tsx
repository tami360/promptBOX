import React from 'react'
import {
  Star, Archive, RotateCcw, Edit2, Trash2,
  Copy, Paperclip, X, FileVideo, FileImage,
  ChevronDown, ChevronRight
} from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { SnsPreview } from './SnsPreview'
import { TagBadge } from './TagBadge'
import { parseTags, type MediaAttachment } from '../types'
import { formatDate, formatFileSize } from '../utils/format'

function Section({
  title, children, defaultOpen = true
}: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = React.useState(defaultOpen)
  return (
    <div className="border-b border-border">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-2 px-4 py-2.5 text-[10px] font-semibold text-txt-muted uppercase tracking-wider hover:text-txt-secondary transition-colors text-left"
      >
        {open ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
        {title}
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = React.useState(false)
  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }
  return (
    <button
      onClick={copy}
      className="p-1 rounded text-txt-muted hover:text-accent transition-colors"
      title="コピー"
    >
      {copied ? <span className="text-[10px] text-green-400">✓</span> : <Copy size={11} />}
    </button>
  )
}

function MediaGrid({ attachments, onDelete }: {
  attachments: MediaAttachment[]
  onDelete: (id: number) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {attachments.map(att => (
        <div key={att.id} className="relative group rounded-lg overflow-hidden border border-border bg-surface-2">
          {att.media_type === 'image' ? (
            <img
              src={`media://${att.filename}`}
              alt={att.original_name}
              className="w-full h-28 object-cover"
            />
          ) : (
            <video
              src={`media://${att.filename}`}
              className="w-full h-28 object-cover"
              controls={false}
              onClick={e => (e.currentTarget as HTMLVideoElement).paused
                ? e.currentTarget.play()
                : e.currentTarget.pause()
              }
            />
          )}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-start justify-end p-1.5">
            <button
              onClick={() => onDelete(att.id)}
              className="p-1 rounded bg-red-500/80 hover:bg-red-500 text-white transition-colors"
            >
              <X size={10} />
            </button>
          </div>
          <div className="px-2 py-1 flex items-center gap-1">
            {att.media_type === 'image'
              ? <FileImage size={10} className="text-txt-muted" />
              : <FileVideo size={10} className="text-txt-muted" />
            }
            <span className="text-[10px] text-txt-muted truncate">{att.original_name}</span>
            <span className="ml-auto text-[10px] text-txt-muted flex-shrink-0">{formatFileSize(att.file_size)}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

export function PromptDetail() {
  const {
    selectedPrompt,
    openEditDrawer,
    deletePrompt,
    archivePrompt,
    restorePrompt,
    toggleFavorite,
    refreshPrompt,
  } = useAppStore()

  const handleAttach = async () => {
    if (!selectedPrompt) return
    await window.api.media.attachFile(selectedPrompt.id)
    await refreshPrompt(selectedPrompt.id)
  }

  const handleDeleteAttachment = async (id: number) => {
    await window.api.media.deleteAttachment(id)
    if (selectedPrompt) await refreshPrompt(selectedPrompt.id)
  }

  const handleDelete = async () => {
    if (!selectedPrompt) return
    if (!confirm(`「${selectedPrompt.title}」を完全に削除しますか？`)) return
    await deletePrompt(selectedPrompt.id)
  }

  const handleArchive = async () => {
    if (!selectedPrompt) return
    if (selectedPrompt.is_archived) {
      await restorePrompt(selectedPrompt.id)
    } else {
      await archivePrompt(selectedPrompt.id)
    }
  }

  if (!selectedPrompt) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center bg-surface-0">
        <div className="text-5xl opacity-10">✦</div>
        <p className="text-xs text-txt-muted">プロンプトを選択してください</p>
      </div>
    )
  }

  const tags = parseTags(selectedPrompt.tags)
  const attachments: MediaAttachment[] = selectedPrompt.attachments ?? []

  return (
    <div className="flex-1 flex flex-col bg-surface-0 overflow-hidden">
      {/* Header */}
      <div className="flex items-start gap-3 px-5 py-4 border-b border-border flex-shrink-0 bg-surface-1">
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-semibold text-txt-primary leading-snug">
            {selectedPrompt.title || '(タイトルなし)'}
          </h2>
          <div className="flex items-center gap-3 mt-1">
            {selectedPrompt.model && (
              <span className="text-[11px] text-accent/80 font-medium">{selectedPrompt.model}</span>
            )}
            <span className="text-[10px] text-txt-muted">
              更新: {formatDate(selectedPrompt.updated_at)}
            </span>
          </div>
        </div>
        {/* Action buttons */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={() => toggleFavorite(selectedPrompt.id)}
            className={`p-1.5 rounded transition-colors ${
              selectedPrompt.is_favorite
                ? 'text-yellow-400 hover:text-yellow-300'
                : 'text-txt-muted hover:text-yellow-400'
            }`}
            title={selectedPrompt.is_favorite ? 'お気に入り解除' : 'お気に入り'}
          >
            <Star size={14} className={selectedPrompt.is_favorite ? 'fill-current' : ''} />
          </button>
          <button
            onClick={handleAttach}
            className="p-1.5 rounded text-txt-muted hover:text-accent transition-colors"
            title="ファイル添付"
          >
            <Paperclip size={14} />
          </button>
          <button
            onClick={() => openEditDrawer(selectedPrompt)}
            className="p-1.5 rounded text-txt-muted hover:text-accent transition-colors"
            title="編集"
          >
            <Edit2 size={14} />
          </button>
          <button
            onClick={handleArchive}
            className="p-1.5 rounded text-txt-muted hover:text-txt-primary transition-colors"
            title={selectedPrompt.is_archived ? 'アーカイブ解除' : 'アーカイブ'}
          >
            {selectedPrompt.is_archived
              ? <RotateCcw size={14} />
              : <Archive size={14} />
            }
          </button>
          <button
            onClick={handleDelete}
            className="p-1.5 rounded text-txt-muted hover:text-red-400 transition-colors"
            title="削除"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto min-h-0">

        {/* SNS Preview */}
        {(selectedPrompt.normalized_url || selectedPrompt.ref_url) && (
          <div className="px-4 py-4 border-b border-border">
            <SnsPreview
              url={selectedPrompt.ref_url}
              normalizedUrl={selectedPrompt.normalized_url}
              snsType={selectedPrompt.sns_type}
            />
          </div>
        )}

        {/* Prompt */}
        {selectedPrompt.prompt && (
          <Section title="プロンプト">
            <div className="relative">
              <pre className="prompt-text text-txt-primary bg-surface-2 rounded px-3 py-2.5 border border-border">
                {selectedPrompt.prompt}
              </pre>
              <div className="absolute top-1.5 right-1.5">
                <CopyButton text={selectedPrompt.prompt} />
              </div>
            </div>
          </Section>
        )}

        {/* Negative Prompt */}
        {selectedPrompt.negative_prompt && (
          <Section title="ネガティブプロンプト">
            <div className="relative">
              <pre className="prompt-text text-red-300/80 bg-surface-2 rounded px-3 py-2.5 border border-border">
                {selectedPrompt.negative_prompt}
              </pre>
              <div className="absolute top-1.5 right-1.5">
                <CopyButton text={selectedPrompt.negative_prompt} />
              </div>
            </div>
          </Section>
        )}

        {/* Tags */}
        {tags.length > 0 && (
          <Section title="タグ">
            <div className="flex flex-wrap gap-1.5">
              {tags.map(t => <TagBadge key={t} tag={t} />)}
            </div>
          </Section>
        )}

        {/* Analysis */}
        {(selectedPrompt.success_reason || selectedPrompt.failure_points || selectedPrompt.reproduction_tips) && (
          <Section title="分析・メモ">
            <div className="space-y-3">
              {selectedPrompt.success_reason && (
                <div>
                  <div className="text-[10px] font-semibold text-green-400/80 mb-1">成功理由</div>
                  <p className="text-xs text-txt-secondary leading-relaxed">{selectedPrompt.success_reason}</p>
                </div>
              )}
              {selectedPrompt.failure_points && (
                <div>
                  <div className="text-[10px] font-semibold text-red-400/80 mb-1">失敗点</div>
                  <p className="text-xs text-txt-secondary leading-relaxed">{selectedPrompt.failure_points}</p>
                </div>
              )}
              {selectedPrompt.reproduction_tips && (
                <div>
                  <div className="text-[10px] font-semibold text-blue-400/80 mb-1">再現Tips</div>
                  <p className="text-xs text-txt-secondary leading-relaxed">{selectedPrompt.reproduction_tips}</p>
                </div>
              )}
            </div>
          </Section>
        )}

        {/* Memo */}
        {selectedPrompt.memo && (
          <Section title="メモ">
            <p className="text-xs text-txt-secondary leading-relaxed whitespace-pre-wrap">
              {selectedPrompt.memo}
            </p>
          </Section>
        )}

        {/* Media */}
        {attachments.length > 0 && (
          <Section title={`添付ファイル (${attachments.length})`}>
            <MediaGrid attachments={attachments} onDelete={handleDeleteAttachment} />
          </Section>
        )}

        {/* Metadata */}
        <Section title="メタデータ" defaultOpen={false}>
          <dl className="space-y-1.5 text-xs">
            <div className="flex gap-3">
              <dt className="text-txt-muted w-20 flex-shrink-0">ID</dt>
              <dd className="text-txt-secondary font-mono">{selectedPrompt.id}</dd>
            </div>
            <div className="flex gap-3">
              <dt className="text-txt-muted w-20 flex-shrink-0">SNS種別</dt>
              <dd className="text-txt-secondary">{selectedPrompt.sns_type}</dd>
            </div>
            {selectedPrompt.normalized_url && (
              <div className="flex gap-3">
                <dt className="text-txt-muted w-20 flex-shrink-0">正規化URL</dt>
                <dd className="text-txt-secondary text-[11px] break-all">{selectedPrompt.normalized_url}</dd>
              </div>
            )}
            <div className="flex gap-3">
              <dt className="text-txt-muted w-20 flex-shrink-0">作成日時</dt>
              <dd className="text-txt-secondary">{formatDate(selectedPrompt.created_at)}</dd>
            </div>
            <div className="flex gap-3">
              <dt className="text-txt-muted w-20 flex-shrink-0">更新日時</dt>
              <dd className="text-txt-secondary">{formatDate(selectedPrompt.updated_at)}</dd>
            </div>
          </dl>
        </Section>

        <div className="h-6" />
      </div>
    </div>
  )
}
