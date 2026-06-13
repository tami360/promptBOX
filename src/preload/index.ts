import { contextBridge, ipcRenderer } from 'electron'

// Type-safe wrappers around IPC channels

const api = {
  db: {
    listPrompts: (filters?: {
      search?: string
      tags?: string[]
      model?: string
      showArchived?: boolean
      favoritesOnly?: boolean
    }) => ipcRenderer.invoke('db:list-prompts', filters ?? {}),

    getPrompt: (id: number) => ipcRenderer.invoke('db:get-prompt', id),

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
    }) => ipcRenderer.invoke('db:create-prompt', input),

    updatePrompt: (id: number, input: {
      title?: string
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
      is_archived?: boolean
    }) => ipcRenderer.invoke('db:update-prompt', id, input),

    deletePrompt: (id: number) => ipcRenderer.invoke('db:delete-prompt', id),
    archivePrompt: (id: number) => ipcRenderer.invoke('db:archive-prompt', id),
    restorePrompt: (id: number) => ipcRenderer.invoke('db:restore-prompt', id),
    listTags: () => ipcRenderer.invoke('db:list-tags'),
    listModels: () => ipcRenderer.invoke('db:list-models'),
    exportJSON: (filters?: { showArchived?: boolean }) =>
      ipcRenderer.invoke('db:export-json', filters ?? {}),
  },

  media: {
    attachFile: (promptId: number) => ipcRenderer.invoke('media:attach-file', promptId),
    listAttachments: (promptId: number) => ipcRenderer.invoke('media:list-attachments', promptId),
    deleteAttachment: (id: number) => ipcRenderer.invoke('media:delete-attachment', id),
  },

  shell: {
    openExternal: (url: string) => ipcRenderer.invoke('shell:open-external', url),
  },

  url: {
    normalize: (url: string) => ipcRenderer.invoke('url:normalize', url),
  },
}

contextBridge.exposeInMainWorld('api', api)

export type ApiType = typeof api
