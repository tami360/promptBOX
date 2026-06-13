import React from 'react'
import { Star, Archive } from 'lucide-react'
import type { Prompt } from '../types'
import { parseTags } from '../types'
import { TagBadge } from './TagBadge'
import { formatDate, truncate } from '../utils/format'

interface PromptCardProps {
  prompt: Prompt
  selected: boolean
  onClick: () => void
}

const SNS_DOT: Record<string, string> = {
  X: '#1da1f2',
  YouTube: '#ff4444',
  TikTok: '#69c9d0',
  Instagram: '#e1306c',
  other: '#6366f1',
}

export function PromptCard({ prompt, selected, onClick }: PromptCardProps) {
  const tags = parseTags(prompt.tags)
  const dotColor = SNS_DOT[prompt.sns_type] ?? SNS_DOT.other

  return (
    <div
      onClick={onClick}
      className={`px-4 py-3 border-b border-border cursor-pointer transition-colors ${
        selected
          ? 'bg-accent/10 border-l-2 border-l-accent'
          : 'hover:bg-surface-3'
      }`}
    >
      {/* Top row */}
      <div className="flex items-start gap-2 mb-1">
        {/* SNS dot */}
        {prompt.normalized_url && (
          <span
            className="mt-0.5 flex-shrink-0 w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: dotColor }}
            title={prompt.sns_type}
          />
        )}
        <span className="flex-1 text-xs font-medium text-txt-primary leading-snug line-clamp-2">
          {prompt.title || '(タイトルなし)'}
        </span>
        {!!prompt.is_favorite && (
          <Star size={11} className="flex-shrink-0 text-yellow-400 fill-yellow-400 mt-0.5" />
        )}
        {!!prompt.is_archived && (
          <Archive size={11} className="flex-shrink-0 text-txt-muted mt-0.5" />
        )}
      </div>

      {/* Model */}
      {prompt.model && (
        <div className="text-[10px] text-accent/80 mb-1 font-medium">{prompt.model}</div>
      )}

      {/* Prompt preview */}
      {prompt.prompt && (
        <p className="text-[11px] text-txt-secondary leading-relaxed line-clamp-2 mb-1.5">
          {truncate(prompt.prompt, 120)}
        </p>
      )}

      {/* Tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-1.5">
          {tags.slice(0, 4).map(t => (
            <TagBadge key={t} tag={t} size="xs" />
          ))}
          {tags.length > 4 && (
            <span className="text-[10px] text-txt-muted">+{tags.length - 4}</span>
          )}
        </div>
      )}

      {/* Date */}
      <div className="text-[10px] text-txt-muted">
        {formatDate(prompt.updated_at)}
      </div>
    </div>
  )
}
