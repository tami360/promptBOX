import React from 'react'
import { Search, X, Loader2 } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { PromptCard } from './PromptCard'

export function PromptList() {
  const { prompts, selectedId, selectPrompt, filters, setFilters, isLoading } = useAppStore()
  const [localSearch, setLocalSearch] = React.useState(filters.search)
  const debounceRef = React.useRef<ReturnType<typeof setTimeout>>()

  React.useEffect(() => {
    setLocalSearch(filters.search)
  }, [filters.search])

  const handleSearchChange = (value: string) => {
    setLocalSearch(value)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setFilters({ search: value })
    }, 300)
  }

  return (
    <div className="w-72 flex-shrink-0 flex flex-col bg-surface-0 border-r border-border h-full">
      {/* Search bar */}
      <div className="px-3 py-2.5 border-b border-border flex-shrink-0">
        <div className="relative flex items-center">
          <Search size={12} className="absolute left-2.5 text-txt-muted pointer-events-none" />
          <input
            type="text"
            placeholder="検索..."
            value={localSearch}
            onChange={e => handleSearchChange(e.target.value)}
            className="w-full bg-surface-2 border border-border rounded px-3 py-1.5 pl-7 text-xs text-txt-primary placeholder:text-txt-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/40 transition-colors"
          />
          {localSearch && (
            <button
              onClick={() => handleSearchChange('')}
              className="absolute right-2 text-txt-muted hover:text-txt-primary transition-colors"
            >
              <X size={11} />
            </button>
          )}
        </div>
        {/* Active filter indicators */}
        <div className="flex flex-wrap gap-1 mt-2">
          {filters.tags.map(tag => (
            <span key={tag} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-accent/20 text-accent-light">
              #{tag}
              <button
                onClick={() => setFilters({ tags: filters.tags.filter(t => t !== tag) })}
                className="opacity-60 hover:opacity-100"
              >×</button>
            </span>
          ))}
          {filters.model && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-surface-3 text-txt-secondary">
              {filters.model}
              <button onClick={() => setFilters({ model: '' })} className="opacity-60 hover:opacity-100">×</button>
            </span>
          )}
        </div>
      </div>

      {/* Count */}
      <div className="px-4 py-1.5 flex items-center gap-2 border-b border-border flex-shrink-0">
        {isLoading ? (
          <Loader2 size={11} className="text-txt-muted animate-spin" />
        ) : (
          <span className="text-[10px] text-txt-muted">{prompts.length} 件</span>
        )}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {!isLoading && prompts.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center px-6">
            <div className="text-3xl opacity-20">📋</div>
            <p className="text-xs text-txt-muted">
              {filters.search || filters.tags.length || filters.model
                ? '検索条件に一致するプロンプトはありません'
                : 'プロンプトがまだありません\n「新規プロンプト」で追加してください'}
            </p>
          </div>
        )}
        {prompts.map(p => (
          <PromptCard
            key={p.id}
            prompt={p}
            selected={p.id === selectedId}
            onClick={() => selectPrompt(p.id)}
          />
        ))}
      </div>
    </div>
  )
}
