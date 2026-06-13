// Type declarations for the contextBridge API exposed by the preload script
// These must stay in sync with src/preload/index.ts

export {}

declare global {
  interface Window {
    api: {
      db: {
        listPrompts: (filters?: {
          search?: string
          tags?: string[]
          model?: string
          showArchived?: boolean
          favoritesOnly?: boolean
        }) => Promise<unknown[]>
        getPrompt: (id: number) => Promise<unknown>
        createPrompt: (input: {
          title: string
          ref_url?: string
          prompt?: string
          negative_prompt?: string
          model?: string
          tags?: string[]
          memo?: string
          success_reason?: string
          failure_points?: string
          reproduction_tips?: string
          is_favorite?: boolean
        }) => Promise<unknown>
        updatePrompt: (id: number, input: Record<string, unknown>) => Promise<unknown>
        deletePrompt: (id: number) => Promise<boolean>
        archivePrompt: (id: number) => Promise<unknown>
        restorePrompt: (id: number) => Promise<unknown>
        listTags: () => Promise<string[]>
        listModels: () => Promise<string[]>
        exportJSON: (filters?: { showArchived?: boolean }) => Promise<{ success: boolean; path?: string }>
      }
      media: {
        attachFile: (promptId: number) => Promise<unknown>
        listAttachments: (promptId: number) => Promise<unknown[]>
        deleteAttachment: (id: number) => Promise<{ success: boolean }>
      }
      shell: {
        openExternal: (url: string) => Promise<{ success: boolean; error?: string }>
      }
      url: {
        normalize: (url: string) => Promise<{ normalized: string; snsType: string; embedId?: string }>
      }
    }
  }
}
