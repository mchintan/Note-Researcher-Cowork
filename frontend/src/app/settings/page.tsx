'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, apiDelete } from '@/lib/api-client'
import { ArrowLeft, Check, Eye, EyeOff, Loader2, Trash2, X } from 'lucide-react'
import Link from 'next/link'

interface ApiKeyOut {
  provider: string
  is_valid: boolean
  last_verified_at: string | null
}

interface ModelOut {
  provider: string
  model_id: string
  display_name: string
}

const PROVIDERS = [
  { id: 'anthropic', name: 'Anthropic', placeholder: 'sk-ant-...' },
  { id: 'openai', name: 'OpenAI', placeholder: 'sk-...' },
  { id: 'google', name: 'Google (Gemini)', placeholder: 'AI...' },
  { id: 'mistral', name: 'Mistral', placeholder: '' },
  { id: 'deepseek', name: 'DeepSeek', placeholder: '' },
  { id: 'groq', name: 'Groq', placeholder: 'gsk_...' },
  { id: 'xai', name: 'xAI (Grok)', placeholder: '' },
]

export default function SettingsPage() {
  const queryClient = useQueryClient()
  const [keyInputs, setKeyInputs] = useState<Record<string, string>>({})
  const [visibleKeys, setVisibleKeys] = useState<Record<string, boolean>>({})
  const [savingProvider, setSavingProvider] = useState<string | null>(null)

  const { data: savedKeys = [] } = useQuery<ApiKeyOut[]>({
    queryKey: ['api-keys'],
    queryFn: () => apiGet('/settings/keys'),
  })

  const { data: availableModels = [] } = useQuery<ModelOut[]>({
    queryKey: ['models'],
    queryFn: () => apiGet('/models'),
  })

  const saveMutation = useMutation({
    mutationFn: (body: { provider: string; key: string }) =>
      apiPost('/settings/keys', body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-keys'] })
      queryClient.invalidateQueries({ queryKey: ['models'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (provider: string) => apiDelete(`/settings/keys/${provider}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-keys'] })
      queryClient.invalidateQueries({ queryKey: ['models'] })
    },
  })

  const handleSave = async (provider: string) => {
    const key = keyInputs[provider]
    if (!key?.trim()) return
    setSavingProvider(provider)
    await saveMutation.mutateAsync({ provider, key: key.trim() })
    setKeyInputs((prev) => ({ ...prev, [provider]: '' }))
    setSavingProvider(null)
  }

  const handleDelete = async (provider: string) => {
    await deleteMutation.mutateAsync(provider)
  }

  const savedProviders = new Set(savedKeys.map((k) => k.provider))

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-8">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="p-1.5 rounded-md hover:bg-[var(--muted)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-2xl font-bold">Settings</h1>
      </div>

      {/* API Keys Section */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">API Keys</h2>
        <p className="text-sm text-[var(--muted-foreground)]">
          Add your API keys for the AI providers you want to use. Keys are encrypted and stored locally.
        </p>

        <div className="space-y-3">
          {PROVIDERS.map((provider) => {
            const isSaved = savedProviders.has(provider.id)
            const inputValue = keyInputs[provider.id] || ''
            const isVisible = visibleKeys[provider.id] || false

            return (
              <div
                key={provider.id}
                className="border border-[var(--border)] rounded-lg p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{provider.name}</span>
                    {isSaved && (
                      <span className="inline-flex items-center gap-1 text-xs text-green-500 bg-green-500/10 px-2 py-0.5 rounded-full">
                        <Check className="w-3 h-3" />
                        Connected
                      </span>
                    )}
                  </div>
                  {isSaved && (
                    <button
                      onClick={() => handleDelete(provider.id)}
                      className="text-[var(--muted-foreground)] hover:text-[var(--destructive)] transition-colors p-1"
                      title="Remove key"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <input
                      type={isVisible ? 'text' : 'password'}
                      placeholder={
                        isSaved
                          ? '••••••••••••  (saved — enter new to replace)'
                          : provider.placeholder || 'Enter API key...'
                      }
                      value={inputValue}
                      onChange={(e) =>
                        setKeyInputs((prev) => ({
                          ...prev,
                          [provider.id]: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 pr-9 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                    />
                    <button
                      onClick={() =>
                        setVisibleKeys((prev) => ({
                          ...prev,
                          [provider.id]: !prev[provider.id],
                        }))
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    >
                      {isVisible ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <button
                    onClick={() => handleSave(provider.id)}
                    disabled={!inputValue.trim() || savingProvider === provider.id}
                    className="px-4 py-2 text-sm font-medium rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
                  >
                    {savingProvider === provider.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Save'
                    )}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Available Models Section */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Available Models</h2>
        {availableModels.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            Add API keys above to see available models.
          </p>
        ) : (
          <div className="border border-[var(--border)] rounded-lg divide-y divide-[var(--border)]">
            {availableModels.map((model) => (
              <div
                key={model.model_id}
                className="flex items-center justify-between px-4 py-3"
              >
                <div>
                  <span className="text-sm font-medium">
                    {model.display_name}
                  </span>
                  <span className="text-xs text-[var(--muted-foreground)] ml-2">
                    {model.model_id}
                  </span>
                </div>
                <span className="text-xs text-[var(--muted-foreground)] capitalize">
                  {model.provider}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
