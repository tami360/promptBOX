import React from 'react'
import {
  Plus, Star, Archive, Tag, Cpu, RotateCcw,
  Download, ChevronDown, ChevronRight, LayoutList
} from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { MODEL_PRESETS } from '../types'

export function Sidebar() {
  const {
    filters, setFilters, resetFilters,
    allTags, allModels,
    openCreateDrawer, exportJSON,
    prompts,
  } = useAppStore()

  const [tagsExpanded, setTagsExpanded] = React.useState(true)
  const [modelsExpanded, setModelsExpanded] = React.useState(true)

  const totalActive = prompts.filter(p => !p.is_archived).length
  const totalArchived = prompts.filter(p => !!p.is_archived).length
  const totalFavorites = prompts.filter(p => !!p.is_favorite && !p.is_archived).length

  const navItem = (
    label: string,
    icon: React.ReactNode,
    count: number,
    onClick: () => void,
    active: boolean
  ) => (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2 px-3 py-1.5 rounded text-xs transition-colors text-left ${
        active
          ? 'bg-accent/15 text-accent-light'
          : 'text-txt-secondary hover:bg-surface-3 hover:text-txt-primary'
      }`}
    >
      {icon}
      <span className="flex-1">{label}</span>
      <span className={`text-[10px] tabular-nums ${active ? 'text-accent/70' : 'text-txt-muted'}`}>
        {count}
      </span>
    </button>
  )

  return (
    <aside className="w-56 flex-shrink-0 flex flex-col bg-surface-1 border-r border-border h-full">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 drag-region">
        <h1 className="text-sm font-semibold text-txt-primary tracking-tight no-drag">
          Prompt Vault
        </h1>
        <p className="text-[10px] text-txt-muted mt-0.5 no-drag">AI プロンプト保管庫</p>
      </div>

      {/* New button */}
      <div className="px-3 pb-3">
        <button
          onClick={openCreateDrawer}
          className="w-full flex items-center gap-2 px-3 py-2 rounded bg-accent hover:bg-accent-light text-white text-xs font-medium transition-colors"
        >
          <Plus size={13} />
          新規プロンプト
        </button>
      </div>

      <div className="section-divider mx-3" />

      {/* Navigation */}
      <nav className="px-2 space-y-0.5 flex-shrink-0">
        {navItem(
          'すべて', <LayoutList size={13} />, totalActive,
          () => setFilters({ showArchived: false, favoritesOnly: false }),
          !filters.showArchived && !filters.favoritesOnly && !filters.model && !filters.tags.length
        )}
        {navItem(
          'お気に入り', <Star size={13} />, totalFavorites,
          () => setFilters({ favoritesOnly: true, showArchived: false }),
          filters.favoritesOnly && !filters.showArchived
        )}
        {navItem(
          'アーカイブ', <Archive size={13} />, totalArchived,
          () => setFilters({ showArchived: true, favoritesOnly: false }),
          filters.showArchived
        )}
      </nav>

      <div className="section-divider mx-3" />

      {/* Scrollable filter area */}
      <div className="flex-1 overflow-y-auto px-2 pb-3 min-h-0">
        {/* Tags */}
        <button
          onClick={() => setTagsExpanded(v => !v)}
          className="w-full flex items-center gap-1.5 px-1 py-1 text-[10px] font-semibold text-txt-muted uppercase tracking-wider hover:text-txt-secondary transition-colors"
        >
          {tagsExpanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
          <Tag size={10} />
          タグ
        </button>
        {tagsExpanded && (
          <div className="mt-1 space-y-0.5">
            {allTags.length === 0 && (
              <p className="px-3 text-[10px] text-txt-muted italic">タグなし</p>
            )}
            {allTags.map(tag => (
              <button
                key={tag}
                onClick={() => {
                  const already = filters.tags.includes(tag)
                  setFilters({ tags: already ? filters.tags.filter(t => t !== tag) : [...filters.tags, tag] })
                }}
                className={`w-full flex items-center gap-2 px-3 py-1 rounded text-xs transition-colors text-left ${
                  filters.tags.includes(tag)
                    ? 'bg-accent/15 text-accent-light'
                    : 'text-txt-secondary hover:bg-surface-3 hover:text-txt-primary'
                }`}
              >
                <span className="truncate">{tag}</span>
              </button>
            ))}
          </div>
        )}

        <div className="section-divider" />

        {/* Models */}
        <button
          onClick={() => setModelsExpanded(v => !v)}
          className="w-full flex items-center gap-1.5 px-1 py-1 text-[10px] font-semibold text-txt-muted uppercase tracking-wider hover:text-txt-secondary transition-colors"
        >
          {modelsExpanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
          <Cpu size={10} />
          モデル
        </button>
        {modelsExpanded && (
          <div className="mt-1 space-y-0.5">
            {/* Presets first */}
            {MODEL_PRESETS.map(model => {
              const hasData = allModels.includes(model)
              return (
                <button
                  key={model}
                  onClick={() => setFilters({ model: filters.model === model ? '' : model })}
                  className={`w-full flex items-center gap-2 px-3 py-1 rounded text-xs transition-colors text-left ${
                    filters.model === model
                      ? 'bg-accent/15 text-accent-light'
                      : hasData
                      ? 'text-txt-secondary hover:bg-surface-3 hover:text-txt-primary'
                      : 'text-txt-muted hover:bg-surface-3 hover:text-txt-secondary'
                  }`}
                >
                  <span className="truncate">{model}</span>
                  {hasData && (
                    <span className={`ml-auto w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                      filters.model === model ? 'bg-accent' : 'bg-surface-4'
                    }`} />
                  )}
                </button>
              )
            })}
            {/* Custom models not in presets */}
            {allModels.filter(m => !MODEL_PRESETS.includes(m as never)).map(model => (
              <button
                key={model}
                onClick={() => setFilters({ model: filters.model === model ? '' : model })}
                className={`w-full flex items-center gap-2 px-3 py-1 rounded text-xs transition-colors text-left ${
                  filters.model === model
                    ? 'bg-accent/15 text-accent-light'
                    : 'text-txt-secondary hover:bg-surface-3 hover:text-txt-primary'
                }`}
              >
                <span className="truncate">{model}</span>
                <span className="ml-auto w-1.5 h-1.5 rounded-full flex-shrink-0 bg-surface-4" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-2 pb-3 pt-1 border-t border-border space-y-1">
        <button
          onClick={resetFilters}
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded text-xs text-txt-muted hover:bg-surface-3 hover:text-txt-secondary transition-colors"
        >
          <RotateCcw size={11} />
          フィルターをリセット
        </button>
        <button
          onClick={exportJSON}
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded text-xs text-txt-muted hover:bg-surface-3 hover:text-txt-secondary transition-colors"
        >
          <Download size={11} />
          JSONエクスポート
        </button>
      </div>
    </aside>
  )
}
