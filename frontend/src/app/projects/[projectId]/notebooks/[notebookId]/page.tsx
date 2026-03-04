'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api-client'
import { ArrowLeft, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import Link from 'next/link'
import { ChatPanel } from '@/components/chat/chat-panel'
import { SourcePanel } from '@/components/sources/source-panel'

interface Notebook {
  id: string
  project_id: string
  name: string
  description: string
  system_prompt: string
}

export default function NotebookPage() {
  const params = useParams()
  const projectId = params.projectId as string
  const notebookId = params.notebookId as string
  const [sourcesOpen, setSourcesOpen] = useState(true)

  const { data: notebook } = useQuery<Notebook>({
    queryKey: ['notebook', notebookId],
    queryFn: () => apiGet(`/notebooks/${notebookId}`),
  })

  return (
    <div className="flex flex-col h-[calc(100vh-2.5rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border)]">
        <Link
          href={`/projects/${projectId}`}
          className="p-1.5 rounded-md hover:bg-[var(--muted)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1">
          <h1 className="font-semibold">{notebook?.name || '...'}</h1>
          {notebook?.description && (
            <p className="text-xs text-[var(--muted-foreground)]">
              {notebook.description}
            </p>
          )}
        </div>
        <button
          onClick={() => setSourcesOpen(!sourcesOpen)}
          className="p-1.5 rounded-md hover:bg-[var(--muted)] transition-colors"
          title={sourcesOpen ? 'Hide sources' : 'Show sources'}
        >
          {sourcesOpen ? (
            <PanelLeftClose className="w-4 h-4" />
          ) : (
            <PanelLeftOpen className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Main content: Sources + Chat */}
      <div className="flex flex-1 overflow-hidden">
        {sourcesOpen && (
          <div className="w-72 flex-shrink-0">
            <SourcePanel notebookId={notebookId} />
          </div>
        )}
        <div className="flex-1">
          <ChatPanel notebookId={notebookId} systemPrompt={notebook?.system_prompt} />
        </div>
      </div>
    </div>
  )
}
