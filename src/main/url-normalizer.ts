export type SnsType = 'X' | 'YouTube' | 'TikTok' | 'Instagram' | 'other'

export interface NormalizeResult {
  normalized: string
  snsType: SnsType
  embedId?: string
}

function extractYouTubeId(url: string): string | null {
  try {
    const u = new URL(url)
    // youtu.be/{id}
    if (u.hostname === 'youtu.be') return u.pathname.slice(1).split('?')[0]
    // youtube.com/watch?v=
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v')
      if (v) return v
      // youtube.com/shorts/{id}
      const m = u.pathname.match(/\/shorts\/([A-Za-z0-9_-]+)/)
      if (m) return m[1]
      // youtube.com/embed/{id}
      const e = u.pathname.match(/\/embed\/([A-Za-z0-9_-]+)/)
      if (e) return e[1]
    }
  } catch {}
  return null
}

function extractXId(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname === 'x.com' || u.hostname === 'twitter.com') {
      const m = u.pathname.match(/\/status\/(\d+)/)
      if (m) return m[1]
    }
  } catch {}
  return null
}

function extractTikTokId(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname.includes('tiktok.com')) {
      const m = u.pathname.match(/\/video\/(\d+)/)
      if (m) return m[1]
    }
  } catch {}
  return null
}

function extractInstagramId(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname.includes('instagram.com')) {
      const m = u.pathname.match(/\/(p|reel|tv)\/([A-Za-z0-9_-]+)/)
      if (m) return m[2]
    }
  } catch {}
  return null
}

export function normalizeUrl(rawUrl: string): NormalizeResult {
  const url = rawUrl.trim()
  if (!url) return { normalized: '', snsType: 'other' }

  // YouTube
  const ytId = extractYouTubeId(url)
  if (ytId) {
    return {
      normalized: `https://www.youtube.com/watch?v=${ytId}`,
      snsType: 'YouTube',
      embedId: ytId,
    }
  }

  // X / Twitter
  const xId = extractXId(url)
  if (xId) {
    try {
      const u = new URL(url)
      const user = u.pathname.split('/')[1]
      return {
        normalized: `https://x.com/${user}/status/${xId}`,
        snsType: 'X',
        embedId: xId,
      }
    } catch {}
  }

  // TikTok
  const ttId = extractTikTokId(url)
  if (ttId) {
    try {
      const u = new URL(url)
      const parts = u.pathname.split('/')
      const userIdx = parts.findIndex(p => p.startsWith('@'))
      const user = userIdx >= 0 ? parts[userIdx] : '@unknown'
      return {
        normalized: `https://www.tiktok.com/${user}/video/${ttId}`,
        snsType: 'TikTok',
        embedId: ttId,
      }
    } catch {}
  }

  // Instagram
  const igId = extractInstagramId(url)
  if (igId) {
    try {
      const u = new URL(url)
      const m = u.pathname.match(/\/(p|reel|tv)\/([A-Za-z0-9_-]+)/)
      const type = m ? m[1] : 'p'
      return {
        normalized: `https://www.instagram.com/${type}/${igId}/`,
        snsType: 'Instagram',
        embedId: igId,
      }
    } catch {}
  }

  // Fallback: return as-is, detect type from hostname
  try {
    const u = new URL(url)
    const h = u.hostname
    let snsType: SnsType = 'other'
    if (h.includes('youtube.com') || h === 'youtu.be') snsType = 'YouTube'
    else if (h === 'x.com' || h.includes('twitter.com')) snsType = 'X'
    else if (h.includes('tiktok.com')) snsType = 'TikTok'
    else if (h.includes('instagram.com')) snsType = 'Instagram'
    return { normalized: url, snsType }
  } catch {
    return { normalized: url, snsType: 'other' }
  }
}
