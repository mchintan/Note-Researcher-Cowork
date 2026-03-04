'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiDelete } from '@/lib/api-client'
import {
  FileText,
  Globe,
  Loader2,
  Plus,
  Trash2,
  Video,
  X,
  AlertCircle,
  CheckCircle2,
  Clock,
  Upload,
} from 'lucide-react'
import { AddSourceDialog } from './add-source-dialog'

interface Source {
  id: string
  notebook_id: string
  source_type: string
  title: string
  uri: string
  ingestion_status: string
  error_message: string | null
  metadata: Record<string, unknown>
  created_at: string
}

const SOURCE_ICONS: Record<string, React.ReactNode> = {
  web: <Globe className="w-4 h-4" />,
  youtube: <Video className="w-4 h-4" />,
  pdf: <FileText className="w-4 h-4" />,
  local_file: <Upload className="w-4 h-4" />,
  text: <FileText className="w-4 h-4" />,
}

const STATUS_ICONS: Record<string, React.ReactNode> = {
  pending: <Clock className="w-3 h-3 text-yellow-500" />,
  processing: <Loader2 className="w-3 h-3 text-blue-500 animate-spin" />,
  completed: <CheckCircle2 className="w-3 h-3 text-green-500" />,
  failed: <AlertCircle className="w-3 h-3 text-red-500" />,
}

export function SourcePanel({ notebookId }: { notebookId: string }) {
  const queryClient = useQueryClient()
  const [showAdd, setShowAdd] = useState(false)

  const { data: sources = [], isLoading } = useQuery<Source[]>({
    queryKey: ['sources', notebookId],
    queryFn: () => apiGet(`/sources/by-notebook/${notebookId}`),
    refetchInterval: 5000, // Poll for ingestion status updates
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/sources/${id}`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['sources', notebookId] }),
  })

  const completedCount = sources.filter(
    (s) => s.ingestion_status === 'completed'
  ).length
  const processingCount = sources.filter(
    (s) => s.ingestion_status === 'processing' || s.ingestion_status === 'pending'
  ).length

  return (
    <div className="flex flex-col h-full border-r border-[var(--border)]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">Sources</span>
          {sources.length > 0 && (
            <span className="text-xs text-[var(--muted-foreground)]">
              {completedCount}/{sources.length}
              {processingCount > 0 && ` (${processingCount} processing)`}
            </span>
          )}
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="p-1 rounded-md hover:bg-[var(--muted)] transition-colors"
          title="Add source"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Source list */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--muted-foreground)]" />
          </div>
        ) : sources.length === 0 ? (
          <div className="px-3 py-6 text-center">
            <p className="text-xs text-[var(--muted-foreground)]">
              No sources yet.
            </p>
            <button
              onClick={() => setShowAdd(true)}
              className="mt-2 text-xs text-[var(--primary)] hover:underline"
            >
              Add a URL, PDF, or video
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {sources.map((source) => (
              <div
                key={source.id}
                className="px-3 py-2 hover:bg-[var(--muted)] transition-colors group"
              >
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 text-[var(--muted-foreground)]">
                    {SOURCE_ICONS[source.source_type] || <FileText className="w-4 h-4" />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium truncate">
                        {source.title}
                      </span>
                      {STATUS_ICONS[source.ingestion_status]}
                    </div>
                    {source.uri && source.source_type !== 'local_file' && (
                      <p className="text-xs text-[var(--muted-foreground)] truncate">
                        {source.uri}
                      </p>
                    )}
                    {source.ingestion_status === 'failed' && source.error_message && (
                      <p className="text-xs text-red-400 mt-0.5 truncate">
                        {source.error_message}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => deleteMutation.mutate(source.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--destructive)] transition-all"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add source dialog */}
      {showAdd && (
        <AddSourceDialog
          notebookId={notebookId}
          onClose={() => setShowAdd(false)}
        />
      )}
    </div>
  )
}
