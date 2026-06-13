import React, { useEffect } from 'react'
import { Sidebar } from './components/Sidebar'
import { PromptList } from './components/PromptList'
import { PromptDetail } from './components/PromptDetail'
import { PromptDrawer } from './components/PromptDrawer'
import { useAppStore } from './store/useAppStore'

export function App() {
  const { loadPrompts, loadMeta } = useAppStore()

  useEffect(() => {
    loadPrompts()
    loadMeta()
  }, [])

  return (
    <div className="flex h-screen bg-surface-0 overflow-hidden">
      <Sidebar />
      <PromptList />
      <PromptDetail />
      <PromptDrawer />
    </div>
  )
}
