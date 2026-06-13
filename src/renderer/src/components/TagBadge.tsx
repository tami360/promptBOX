import React from 'react'

interface TagBadgeProps {
  tag: string
  active?: boolean
  onClick?: () => void
  onRemove?: () => void
  size?: 'sm' | 'xs'
}

export function TagBadge({ tag, active, onClick, onRemove, size = 'sm' }: TagBadgeProps) {
  const base = size === 'xs'
    ? 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium'
    : 'inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium'

  const color = active
    ? 'bg-accent/20 text-accent-light border border-accent/40'
    : 'bg-surface-3 text-txt-secondary border border-border hover:border-accent/40 hover:text-txt-primary'

  return (
    <span
      className={`${base} ${color} ${onClick ? 'cursor-pointer transition-colors' : ''}`}
      onClick={onClick}
    >
      {tag}
      {onRemove && (
        <button
          onClick={e => { e.stopPropagation(); onRemove() }}
          className="ml-0.5 opacity-60 hover:opacity-100 text-txt-secondary hover:text-red-400 transition-colors"
          aria-label={`Remove tag ${tag}`}
        >
          ×
        </button>
      )}
    </span>
  )
}
