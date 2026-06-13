import { create } from 'zustand'
import type { Prompt, PromptFilters, PromptFormData } from '../types'
import { parseTags } from '../types'

interface AppState {
  // Data
  prompts: Prompt[]
  allTags: string[]
  allModels: string[]

  // Selection
  selectedId: number | null

  // Filters
  filters: PromptFilters

  // UI state
  isLoading: boolean
  drawerOpen: boolean
  drawerMode: 'create' | 'edit'
  editingPrompt: Prompt | null

  // Computed
  selectedPrompt: Prompt | null

  // Actions
  loadPrompts: () => Promise<void>
  loadMeta: () => Promise<void>
  selectPrompt: (id: number | null) => Promise<void>
  setFilters: (patch: Partial<PromptFilters>) => void
  resetFilters: () => void

  openCreateDrawer: () => void
  openEditDrawer: (prompt: Prompt) => void
  closeDrawer: () => void

  createPrompt: (data: PromptFormData) => Promise<Prompt>
  updatePrompt: (id: number, data: Partial<PromptFormData> & { is_archived?: boolean }) => Promise<Prompt | null>
  deletePrompt: (id: number) => Promise<void>
  archivePrompt: (id: number) => Promise<void>
  restorePrompt: (id: number) => Promise<void>
  toggleFavorite: (id: number) => Promise<void>
  exportJSON: () => Promise<void>

  refreshPrompt: (id: number) => Promise<void>
}

const DEFAULT_FILTERS: PromptFilters = {
  search: '',
  tags: [],
  model: '',
  showArchived: false,
  favoritesOnly: false,
}

export const useAppStore = create<AppState>((set, get) => ({
  prompts: [],
  allTags: [],
  allModels: [],
  selectedId: null,
  filters: { ...DEFAULT_FILTERS },
  isLoading: false,
  drawerOpen: false,
  drawerMode: 'create',
  editingPrompt: null,
  selectedPrompt: null,

  loadPrompts: async () => {
    set({ isLoading: true })
    try {
      const { filters } = get()
      const rows: Prompt[] = await window.api.db.listPrompts({
        search: filters.search || undefined,
        tags: filters.tags.length ? filters.tags : undefined,
        model: filters.model || undefined,
        showArchived: filters.showArchived,
        favoritesOnly: filters.favoritesOnly,
      })
      set({ prompts: rows, isLoading: false })
      // Keep selected if still in list
      const { selectedId } = get()
      if (selectedId && !rows.find(r => r.id === selectedId)) {
        set({ selectedId: null, selectedPrompt: null })
      }
    } catch (err) {
      console.error('loadPrompts error:', err)
      set({ isLoading: false })
    }
  },

  loadMeta: async () => {
    const [tags, models] = await Promise.all([
      window.api.db.listTags(),
      window.api.db.listModels(),
    ])
    set({ allTags: tags as string[], allModels: models as string[] })
  },

  selectPrompt: async (id) => {
    if (!id) {
      set({ selectedId: null, selectedPrompt: null })
      return
    }
    set({ selectedId: id })
    try {
      const prompt = await window.api.db.getPrompt(id) as Prompt | null
      set({ selectedPrompt: prompt })
    } catch {
      set({ selectedPrompt: null })
    }
  },

  setFilters: (patch) => {
    set(s => ({ filters: { ...s.filters, ...patch } }))
    get().loadPrompts()
  },

  resetFilters: () => {
    set({ filters: { ...DEFAULT_FILTERS } })
    get().loadPrompts()
  },

  openCreateDrawer: () => set({ drawerOpen: true, drawerMode: 'create', editingPrompt: null }),
  openEditDrawer: (prompt) => set({ drawerOpen: true, drawerMode: 'edit', editingPrompt: prompt }),
  closeDrawer: () => set({ drawerOpen: false, editingPrompt: null }),

  createPrompt: async (data) => {
    const created = await window.api.db.createPrompt({
      ...data,
      tags: data.tags,
    }) as Prompt
    await Promise.all([get().loadPrompts(), get().loadMeta()])
    get().selectPrompt(created.id)
    return created
  },

  updatePrompt: async (id, data) => {
    const updated = await window.api.db.updatePrompt(id, data) as Prompt | null
    if (!updated) return null
    await Promise.all([get().loadPrompts(), get().loadMeta()])
    // Refresh selected if it was updated
    if (get().selectedId === id) {
      set({ selectedPrompt: updated })
    }
    return updated
  },

  deletePrompt: async (id) => {
    await window.api.db.deletePrompt(id)
    if (get().selectedId === id) {
      set({ selectedId: null, selectedPrompt: null })
    }
    await Promise.all([get().loadPrompts(), get().loadMeta()])
  },

  archivePrompt: async (id) => {
    await window.api.db.archivePrompt(id)
    if (get().selectedId === id) {
      set({ selectedId: null, selectedPrompt: null })
    }
    await Promise.all([get().loadPrompts(), get().loadMeta()])
  },

  restorePrompt: async (id) => {
    await window.api.db.restorePrompt(id)
    await Promise.all([get().loadPrompts(), get().loadMeta()])
  },

  toggleFavorite: async (id) => {
    const prompt = get().prompts.find(p => p.id === id) ?? get().selectedPrompt
    if (!prompt) return
    await window.api.db.updatePrompt(id, { is_favorite: !prompt.is_favorite })
    await get().loadPrompts()
    if (get().selectedId === id) {
      const updated = await window.api.db.getPrompt(id) as Prompt | null
      set({ selectedPrompt: updated })
    }
  },

  exportJSON: async () => {
    await window.api.db.exportJSON()
  },

  refreshPrompt: async (id) => {
    const prompt = await window.api.db.getPrompt(id) as Prompt | null
    if (get().selectedId === id) {
      set({ selectedPrompt: prompt })
    }
    // Also refresh in list
    set(s => ({
      prompts: s.prompts.map(p => p.id === id && prompt ? prompt : p)
    }))
  },
}))

// Derived helpers
export function getTagsFromPrompt(p: Prompt): string[] {
  return parseTags(p.tags)
}
