'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, apiDelete } from '@/lib/api-client'
import { ArrowLeft, BookOpen, Loader2, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'

interface Project {
  id: string
  name: string
  description: string
}

interface Notebook {
  id: string
  project_id: string
  name: string
  description: string
}

export default function ProjectPage() {
  const params = useParams()
  const projectId = params.projectId as string
  const queryClient = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')

  const { data: project } = useQuery<Project>({
    queryKey: ['project', projectId],
    queryFn: () => apiGet(`/projects/${projectId}`),
  })

  const { data: notebooks = [], isLoading } = useQuery<Notebook[]>({
    queryKey: ['notebooks', projectId],
    queryFn: () => apiGet(`/notebooks/by-project/${projectId}`),
  })

  const createMutation = useMutation({
    mutationFn: (body: { project_id: string; name: string }) =>
      apiPost('/notebooks', body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notebooks', projectId] })
      setShowCreate(false)
      setNewName('')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/notebooks/${id}`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['notebooks', projectId] }),
  })

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/projects"
          className="p-1.5 rounded-md hover:bg-[var(--muted)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{project?.name || '...'}</h1>
          {project?.description && (
            <p className="text-sm text-[var(--muted-foreground)]">
              {project.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Notebooks</h2>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          New Notebook
        </button>
      </div>

      {showCreate && (
        <div className="border border-[var(--border)] rounded-lg p-4 space-y-3">
          <input
            type="text"
            placeholder="Notebook name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            autoFocus
            className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newName.trim()) {
                createMutation.mutate({
                  project_id: projectId,
                  name: newName,
                })
              }
            }}
          />
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => setShowCreate(false)}
              className="px-3 py-1.5 text-sm rounded-md hover:bg-[var(--muted)] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() =>
                createMutation.mutate({
                  project_id: projectId,
                  name: newName,
                })
              }
              disabled={!newName.trim()}
              className="px-3 py-1.5 text-sm font-medium rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50 hover:opacity-90 transition-opacity"
            >
              Create
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--muted-foreground)]" />
        </div>
      ) : notebooks.length === 0 ? (
        <div className="text-center py-12 space-y-2">
          <BookOpen className="w-12 h-12 mx-auto text-[var(--muted-foreground)]" />
          <p className="text-[var(--muted-foreground)]">
            No notebooks yet. Create one to start researching.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {notebooks.map((nb) => (
            <Link
              key={nb.id}
              href={`/projects/${projectId}/notebooks/${nb.id}`}
              className="flex items-center justify-between p-4 border border-[var(--border)] rounded-lg hover:bg-[var(--muted)] transition-colors group"
            >
              <div className="flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-[var(--muted-foreground)]" />
                <span className="font-medium">{nb.name}</span>
              </div>
              <button
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  deleteMutation.mutate(nb.id)
                }}
                className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md hover:bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--destructive)] transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
