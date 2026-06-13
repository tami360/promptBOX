export type SnsType = 'X' | 'YouTube' | 'TikTok' | 'Instagram' | 'other'

export interface MediaAttachment {
  id: number
  prompt_id: number
  filename: string
  original_name: string
  media_type: 'image' | 'video'
  mime_type: string
  file_size: number
  created_at: string
}

export interface Prompt {
  id: number
  title: string
  ref_url: string
  normalized_url: string
  sns_type: SnsType
  prompt: string
  negative_prompt: string
  model: string
  tags: string        // raw JSON from DB; parse with parseTags()
  memo: string
  success_reason: string
  failure_points: string
  reproduction_tips: string
  is_favorite: number
  is_archived: number
  created_at: string
  updated_at: string
  attachments?: MediaAttachment[]
}

export interface PromptFormData {
  title: string
  ref_url: string
  prompt: string
  negative_prompt: string
  model: string
  tags: string[]
  memo: string
  success_reason: string
  failure_points: string
  reproduction_tips: string
  is_favorite: boolean
}

export interface PromptFilters {
  search: string
  tags: string[]
  model: string
  showArchived: boolean
  favoritesOnly: boolean
}

export const MODEL_PRESETS = [
  'Seedance', 'Vidu', 'Kling', 'Sora', 'Veo',
  'Runway', 'Luma', 'Pika', 'Midjourney', 'Niji', 'GPT Image',
] as const

export const TAG_TEMPLATES = {
  スタイル: ['realistic', 'anime', 'cinematic', 'watercolor', 'oil painting', 'sketch', 'pixel art', '3D render'],
  クオリティ: ['4k', '8k', 'masterpiece', 'highly detailed', 'photorealistic', 'ultra HD'],
  ライティング: ['golden hour', 'studio lighting', 'dramatic lighting', 'neon lights', 'soft light', 'backlit'],
  構図: ['portrait', 'landscape', 'close-up', 'wide angle', 'aerial view', 'bokeh'],
  テーマ: ['character', 'nature', 'architecture', 'abstract', 'sci-fi', 'fantasy'],
  動画: ['slow motion', 'timelapse', 'pan left', 'zoom in', 'camera orbit', 'tracking shot'],
}

export const SNS_LABELS: Record<SnsType, string> = {
  X: 'X (Twitter)',
  YouTube: 'YouTube',
  TikTok: 'TikTok',
  Instagram: 'Instagram',
  other: 'その他',
}

export function parseTags(raw: string): string[] {
  try { return JSON.parse(raw) } catch { return [] }
}

export function isFavorite(p: Prompt): boolean { return !!p.is_favorite }
export function isArchived(p: Prompt): boolean { return !!p.is_archived }
