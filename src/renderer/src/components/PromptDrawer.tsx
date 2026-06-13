import React from 'react'
import { X, ChevronDown, ChevronRight, Plus, Link } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { TagBadge } from './TagBadge'
import { MODEL_PRESETS, TAG_TEMPLATES, parseTags, type PromptFormData } from '../types'

const EMPTY_FORM: PromptFormData = {
  title: '',
  ref_url: '',
  prompt: '',
  negative_prompt: '',
  model: '',
  tags: [],
  memo: '',
  success_reason: '',
  failure_points: '',
  reproduction_tips: '',
  is_favorite: false,
}

function Field({
  label, children, required
}: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <div className="mb-4">
      <label className="field-label">
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

function CollapsibleSection({
  title, children, defaultOpen = true
}: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = React.useState(defaultOpen)
  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-2 py-2 text-[10px] font-semibold text-txt-muted uppercase tracking-wider hover:text-txt-secondary transition-colors"
      >
        {open ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
        {title}
      </button>
      {open && <div>{children}</div>}
    </div>
  )
}

function TagInput({
  tags, onChange
}: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [input, setInput] = React.useState('')
  const [templateOpen, setTemplateOpen] = React.useState(false)

  const addTag = (tag: string) => {
    const t = tag.trim().toLowerCase()
    if (t && !tags.includes(t)) onChange([...tags, t])
    setInput('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ',') && input.trim()) {
      e.preventDefault()
      addTag(input)
    }
    if (e.key === 'Backspace' && !input && tags.length) {
      onChange(tags.slice(0, -1))
    }
  }

  return (
    <div>
      {/* Current tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {tags.map(t => (
            <TagBadge
              key={t}
              tag={t}
              active
              onRemove={() => onChange(tags.filter(x => x !== t))}
            />
          ))}
        </div>
      )}

      {/* Input */}
      <input
        type="text"
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="タグを入力してEnter..."
        className="field-input"
      />

      {/* Template toggle */}
      <button
        type="button"
        onClick={() => setTemplateOpen(v => !v)}
        className="mt-1.5 text-[10px] text-accent hover:text-accent-light transition-colors flex items-center gap-1"
      >
        <Plus size={9} />
        テンプレートタグ
      </button>

      {templateOpen && (
        <div className="mt-2 space-y-2 bg-surface-2 rounded-lg p-3 border border-border">
          {Object.entries(TAG_TEMPLATES).map(([group, groupTags]) => (
            <div key={group}>
              <div className="text-[10px] font-semibold text-txt-muted mb-1">{group}</div>
              <div className="flex flex-wrap gap-1">
                {groupTags.map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => addTag(t)}
                    disabled={tags.includes(t)}
                    className={`px-1.5 py-0.5 rounded text-[10px] border transition-colors ${
                      tags.includes(t)
                        ? 'bg-accent/15 text-accent-light border-accent/30 opacity-50'
                        : 'bg-surface-3 text-txt-secondary border-border hover:border-accent/40 hover:text-txt-primary'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function PromptDrawer() {
  const { drawerOpen, drawerMode, editingPrompt, closeDrawer, createPrompt, updatePrompt } = useAppStore()
  const [form, setForm] = React.useState<PromptFormData>(EMPTY_FORM)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [errors, setErrors] = React.useState<Partial<Record<keyof PromptFormData, string>>>({})
  const [urlPreview, setUrlPreview] = React.useState<{ normalized: string; snsType: string } | null>(null)

  // Reset form when drawer opens
  React.useEffect(() => {
    if (!drawerOpen) return
    if (drawerMode === 'edit' && editingPrompt) {
      setForm({
        title: editingPrompt.title,
        ref_url: editingPrompt.ref_url,
        prompt: editingPrompt.prompt,
        negative_prompt: editingPrompt.negative_prompt,
        model: editingPrompt.model,
        tags: parseTags(editingPrompt.tags),
        memo: editingPrompt.memo,
        success_reason: editingPrompt.success_reason,
        failure_points: editingPrompt.failure_points,
        reproduction_tips: editingPrompt.reproduction_tips,
        is_favorite: !!editingPrompt.is_favorite,
      })
    } else {
      setForm({ ...EMPTY_FORM })
    }
    setErrors({})
    setUrlPreview(null)
  }, [drawerOpen, drawerMode, editingPrompt])

  const set = <K extends keyof PromptFormData>(key: K, value: PromptFormData[K]) => {
    setForm(f => ({ ...f, [key]: value }))
    if (errors[key]) setErrors(e => ({ ...e, [key]: undefined }))
  }

  const handleUrlBlur = async () => {
    if (!form.ref_url.trim()) { setUrlPreview(null); return }
    try {
      const result = await window.api.url.normalize(form.ref_url)
      setUrlPreview({ normalized: result.normalized, snsType: result.snsType })
    } catch {}
  }

  const validate = () => {
    const errs: typeof errors = {}
    if (!form.title.trim()) errs.title = 'タイトルを入力してください'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate() || isSubmitting) return
    setIsSubmitting(true)
    try {
      if (drawerMode === 'create') {
        await createPrompt(form)
      } else if (drawerMode === 'edit' && editingPrompt) {
        await updatePrompt(editingPrompt.id, form)
      }
      closeDrawer()
    } catch (err) {
      console.error('Submit error:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!drawerOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40 animate-fade-in"
        onClick={closeDrawer}
      />

      {/* Drawer panel */}
      <div className="fixed right-0 top-0 bottom-0 w-[600px] max-w-full bg-surface-1 border-l border-border z-50 flex flex-col drawer-enter shadow-2xl">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border flex-shrink-0">
          <h2 className="flex-1 text-sm font-semibold text-txt-primary">
            {drawerMode === 'create' ? '新規プロンプト' : 'プロンプトを編集'}
          </h2>
          <button
            onClick={closeDrawer}
            className="p-1.5 rounded text-txt-muted hover:text-txt-primary hover:bg-surface-3 transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto min-h-0 px-5 py-4">

          <CollapsibleSection title="基本情報">
            <Field label="タイトル" required>
              <input
                type="text"
                value={form.title}
                onChange={e => set('title', e.target.value)}
                placeholder="プロンプトのタイトル..."
                className={`field-input ${errors.title ? 'border-red-500' : ''}`}
                autoFocus
              />
              {errors.title && <p className="text-[10px] text-red-400 mt-1">{errors.title}</p>}
            </Field>

            <Field label="使用モデル">
              <div className="space-y-2">
                <input
                  type="text"
                  value={form.model}
                  onChange={e => set('model', e.target.value)}
                  placeholder="モデル名を入力..."
                  list="model-presets"
                  className="field-input"
                />
                <datalist id="model-presets">
                  {MODEL_PRESETS.map(m => <option key={m} value={m} />)}
                </datalist>
                <div className="flex flex-wrap gap-1">
                  {MODEL_PRESETS.map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => set('model', form.model === m ? '' : m)}
                      className={`px-2 py-0.5 rounded text-[10px] border transition-colors ${
                        form.model === m
                          ? 'bg-accent/20 text-accent-light border-accent/40'
                          : 'bg-surface-2 text-txt-muted border-border hover:border-border-light hover:text-txt-secondary'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </Field>

            <Field label="タグ">
              <TagInput tags={form.tags} onChange={t => set('tags', t)} />
            </Field>

            <div className="flex items-center gap-2 mb-4">
              <input
                type="checkbox"
                id="is_favorite"
                checked={form.is_favorite}
                onChange={e => set('is_favorite', e.target.checked)}
                className="accent-yellow-400"
              />
              <label htmlFor="is_favorite" className="text-xs text-txt-secondary cursor-pointer">
                お気に入りに追加
              </label>
            </div>
          </CollapsibleSection>

          <div className="section-divider" />

          <CollapsibleSection title="参照URL">
            <Field label="SNS投稿URL">
              <div className="relative">
                <Link size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-txt-muted pointer-events-none" />
                <input
                  type="url"
                  value={form.ref_url}
                  onChange={e => set('ref_url', e.target.value)}
                  onBlur={handleUrlBlur}
                  placeholder="https://..."
                  className="field-input pl-7"
                />
              </div>
              {urlPreview && (
                <div className="mt-1.5 flex items-center gap-2 text-[10px]">
                  <span className="text-txt-muted">正規化済み:</span>
                  <span className="text-accent font-medium">{urlPreview.snsType}</span>
                  <span className="text-txt-secondary truncate">{urlPreview.normalized}</span>
                </div>
              )}
            </Field>
          </CollapsibleSection>

          <div className="section-divider" />

          <CollapsibleSection title="プロンプト">
            <Field label="プロンプト">
              <textarea
                value={form.prompt}
                onChange={e => set('prompt', e.target.value)}
                placeholder="生成に使用したプロンプトを入力..."
                rows={6}
                className="field-input font-mono text-[11px] leading-relaxed"
              />
            </Field>

            <Field label="ネガティブプロンプト">
              <textarea
                value={form.negative_prompt}
                onChange={e => set('negative_prompt', e.target.value)}
                placeholder="ネガティブプロンプトを入力..."
                rows={4}
                className="field-input font-mono text-[11px] leading-relaxed"
              />
            </Field>
          </CollapsibleSection>

          <div className="section-divider" />

          <CollapsibleSection title="分析" defaultOpen={false}>
            <Field label="成功理由">
              <textarea
                value={form.success_reason}
                onChange={e => set('success_reason', e.target.value)}
                placeholder="うまくいった理由..."
                rows={3}
                className="field-input"
              />
            </Field>
            <Field label="失敗点">
              <textarea
                value={form.failure_points}
                onChange={e => set('failure_points', e.target.value)}
                placeholder="改善が必要な点..."
                rows={3}
                className="field-input"
              />
            </Field>
            <Field label="再現Tips">
              <textarea
                value={form.reproduction_tips}
                onChange={e => set('reproduction_tips', e.target.value)}
                placeholder="再現するためのポイント..."
                rows={3}
                className="field-input"
              />
            </Field>
          </CollapsibleSection>

          <div className="section-divider" />

          <CollapsibleSection title="メモ" defaultOpen={false}>
            <Field label="自由メモ">
              <textarea
                value={form.memo}
                onChange={e => set('memo', e.target.value)}
                placeholder="その他のメモ..."
                rows={4}
                className="field-input"
              />
            </Field>
          </CollapsibleSection>

          <div className="h-4" />
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-border flex-shrink-0 bg-surface-1">
          <button
            type="button"
            onClick={closeDrawer}
            className="btn-ghost"
            disabled={isSubmitting}
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="btn-primary min-w-[80px]"
          >
            {isSubmitting ? '保存中...' : drawerMode === 'create' ? '作成' : '更新'}
          </button>
        </div>
      </div>
    </>
  )
}
