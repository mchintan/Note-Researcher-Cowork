'use client'

import { useState, useRef, useEffect } from 'react'
import { ChevronDown } from 'lucide-react'

interface Model {
  provider: string
  model_id: string
  display_name: string
}

export function ModelSelector({
  models,
  selected,
  onSelect,
}: {
  models: Model[]
  selected: string
  onSelect: (modelId: string) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Close on click outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const selectedModel = models.find((m) => m.model_id === selected)

  if (models.length === 0) {
    return (
      <div className="px-3 py-2 text-xs text-[var(--muted-foreground)] border border-[var(--border)] rounded-lg">
        No models
      </div>
    )
  }

  // Group by provider
  const grouped = models.reduce(
    (acc, m) => {
      if (!acc[m.provider]) acc[m.provider] = []
      acc[m.provider].push(m)
      return acc
    },
    {} as Record<string, Model[]>
  )

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border border-[var(--border)] rounded-lg hover:bg-[var(--muted)] transition-colors whitespace-nowrap"
      >
        {selectedModel?.display_name || 'Select model'}
        <ChevronDown className="w-3 h-3" />
      </button>

      {open && (
        <div className="absolute bottom-full mb-1 left-0 w-64 max-h-72 overflow-y-auto border border-[var(--border)] rounded-lg bg-[var(--background)] shadow-lg z-50">
          {Object.entries(grouped).map(([provider, providerModels]) => (
            <div key={provider}>
              <div className="px-3 py-1.5 text-xs font-semibold text-[var(--muted-foreground)] uppercase tracking-wider bg-[var(--muted)]">
                {provider}
              </div>
              {providerModels.map((model) => (
                <button
                  key={model.model_id}
                  onClick={() => {
                    onSelect(model.model_id)
                    setOpen(false)
                  }}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-[var(--muted)] transition-colors ${
                    model.model_id === selected
                      ? 'bg-[var(--accent)] font-medium'
                      : ''
                  }`}
                >
                  {model.display_name}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
