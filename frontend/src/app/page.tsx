'use client'

import { useBackendHealth } from '@/hooks/use-backend-health'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api-client'
import { FolderOpen, Settings, ArrowRight } from 'lucide-react'
import Link from 'next/link'

interface ModelOut {
  provider: string
  model_id: string
  display_name: string
}

export default function Home() {
  const { data, isLoading, error } = useBackendHealth()

  const { data: models = [] } = useQuery<ModelOut[]>({
    queryKey: ['models'],
    queryFn: () => apiGet('/models'),
    enabled: !!data,
  })

  const isOnline = !isLoading && !error && data

  return (
    <div className="flex min-h-[calc(100vh-2.5rem)] items-center justify-center">
      <div className="text-center space-y-6">
        <h1 className="text-4xl font-bold tracking-tight">
          Note Researcher Cowork
        </h1>
        <p className="text-lg text-[var(--muted-foreground)]">
          AI-powered research, co-work, and presentations
        </p>

        {/* Status */}
        <div className="flex items-center justify-center gap-2 text-sm">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              isLoading
                ? 'bg-yellow-500'
                : error
                  ? 'bg-red-500'
                  : 'bg-green-500'
            }`}
          />
          <span className="text-[var(--muted-foreground)]">
            Backend:{' '}
            {isLoading
              ? 'Connecting...'
              : error
                ? 'Offline'
                : `Online (v${data?.version})`}
          </span>
          {isOnline && (
            <>
              <span className="text-[var(--muted-foreground)]">·</span>
              <span className="text-[var(--muted-foreground)]">
                {models.length} model{models.length !== 1 ? 's' : ''} available
              </span>
            </>
          )}
        </div>

        {/* Action buttons */}
        {isOnline && (
          <div className="flex items-center justify-center gap-3 pt-2">
            {models.length === 0 ? (
              <Link
                href="/settings"
                className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity"
              >
                <Settings className="w-4 h-4" />
                Add API Keys to Get Started
              </Link>
            ) : (
              <>
                <Link
                  href="/projects"
                  className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity"
                >
                  <FolderOpen className="w-4 h-4" />
                  Open Projects
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/settings"
                  className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  Settings
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
