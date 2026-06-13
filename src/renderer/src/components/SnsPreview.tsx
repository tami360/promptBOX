import React from 'react'
import { ExternalLink } from 'lucide-react'
import type { SnsType } from '../types'

interface SnsPreviewProps {
  url: string
  normalizedUrl: string
  snsType: SnsType
}

function extractYouTubeId(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname === 'youtu.be') return u.pathname.slice(1).split('?')[0]
    const v = u.searchParams.get('v')
    if (v) return v
    const m = u.pathname.match(/\/(?:shorts|embed)\/([A-Za-z0-9_-]+)/)
    return m ? m[1] : null
  } catch { return null }
}

function extractTikTokId(url: string): string | null {
  try {
    const m = url.match(/\/video\/(\d+)/)
    return m ? m[1] : null
  } catch { return null }
}

const SNS_COLORS: Record<SnsType, string> = {
  X: '#1da1f2',
  YouTube: '#ff0000',
  TikTok: '#69c9d0',
  Instagram: '#e1306c',
  other: '#6366f1',
}

const SNS_ICONS: Record<SnsType, string> = {
  X: 'X',
  YouTube: 'YT',
  TikTok: 'TK',
  Instagram: 'IG',
  other: '🔗',
}

export function SnsPreview({ url, normalizedUrl, snsType }: SnsPreviewProps) {
  const displayUrl = normalizedUrl || url
  if (!displayUrl) return null

  const openExternal = () => {
    window.api.shell.openExternal(displayUrl)
  }

  // YouTube embed
  if (snsType === 'YouTube') {
    const videoId = extractYouTubeId(displayUrl)
    if (videoId) {
      return (
        <div className="rounded-lg overflow-hidden border border-border bg-surface-2">
          <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
            <iframe
              className="absolute inset-0 w-full h-full"
              src={`https://www.youtube.com/embed/${videoId}`}
              title="YouTube preview"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
            />
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-surface-1">
            <span className="text-[10px] font-bold text-red-500">YT</span>
            <span className="text-xs text-txt-secondary truncate flex-1">{displayUrl}</span>
            <button onClick={openExternal} className="text-txt-muted hover:text-accent transition-colors">
              <ExternalLink size={12} />
            </button>
          </div>
        </div>
      )
    }
  }

  // TikTok embed
  if (snsType === 'TikTok') {
    const videoId = extractTikTokId(displayUrl)
    if (videoId) {
      return (
        <div className="rounded-lg overflow-hidden border border-border bg-surface-2">
          <div className="relative w-full" style={{ height: '480px' }}>
            <iframe
              className="absolute inset-0 w-full h-full"
              src={`https://www.tiktok.com/embed/${videoId}`}
              title="TikTok preview"
              sandbox="allow-scripts allow-same-origin allow-popups"
              allowFullScreen
            />
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-surface-1">
            <span className="text-[10px] font-bold" style={{ color: '#69c9d0' }}>TK</span>
            <span className="text-xs text-txt-secondary truncate flex-1">{displayUrl}</span>
            <button onClick={openExternal} className="text-txt-muted hover:text-accent transition-colors">
              <ExternalLink size={12} />
            </button>
          </div>
        </div>
      )
    }
  }

  // Fallback: styled link card
  const color = SNS_COLORS[snsType]
  const icon = SNS_ICONS[snsType]

  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-lg border border-border bg-surface-2 hover:border-border-light transition-colors group cursor-pointer"
      onClick={openExternal}
    >
      <div
        className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
        style={{ backgroundColor: color }}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-txt-primary">{snsType}</div>
        <div className="text-[11px] text-txt-secondary truncate">{displayUrl}</div>
      </div>
      <ExternalLink size={14} className="text-txt-muted group-hover:text-accent transition-colors flex-shrink-0" />
    </div>
  )
}
