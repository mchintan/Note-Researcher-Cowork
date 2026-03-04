'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, apiDelete } from '@/lib/api-client'
import { FolderOpen, Plus, Trash2, Settings, Loader2 } from 'lucide-react'
import Link from 'next/link'

interface Project {
  id: string
  name: string
  description: string
  created_at: string
  updated_at: string
}

export default function ProjectsPage() {
  const queryClient = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: () => apiGet('/projects'),
  })

  const createMutation = useMutation({
    mutationFn: (body: { name: string; description: string }) =>
      apiPost('/projects', body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      setShowCreate(false)
      setNewName('')
      setNewDesc('')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/projects/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  })

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Projects</h1>
        <div className="flex items-center gap-2">
          <Link
            href="/settings"
            className="p-2 rounded-md hover:bg-[var(--muted)] transition-colors"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </Link>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            New Project
          </button>
        </div>
      </div>

      {/* Create project form */}
      {showCreate && (
        <div className="border border-[var(--border)] rounded-lg p-4 space-y-3">
          <input
            type="text"
            placeholder="Project name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            autoFocus
            className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
          />
          <input
            type="text"
            placeholder="Description (optional)"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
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
                  name: newName,
                  description: newDesc,
                })
              }
              disabled={!newName.trim() || createMutation.isPending}
              className="px-3 py-1.5 text-sm font-medium rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50 hover:opacity-90 transition-opacity"
            >
              {createMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Create'
              )}
            </button>
          </div>
        </div>
      )}

      {/* Project list */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--muted-foreground)]" />
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-12 space-y-2">
          <FolderOpen className="w-12 h-12 mx-auto text-[var(--muted-foreground)]" />
          <p className="text-[var(--muted-foreground)]">
            No projects yet. Create one to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="flex items-center justify-between p-4 border border-[var(--border)] rounded-lg hover:bg-[var(--muted)] transition-colors group"
            >
              <div className="space-y-0.5">
                <h3 className="font-medium">{project.name}</h3>
                {project.description && (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    {project.description}
                  </p>
                )}
              </div>
              <button
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  deleteMutation.mutate(project.id)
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
