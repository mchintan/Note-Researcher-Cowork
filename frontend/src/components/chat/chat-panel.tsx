'use client'

import { useCallback, useRef, useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api-client'
import { Loader2, Send } from 'lucide-react'
import { ModelSelector } from './model-selector'
import { ChatMessage } from './chat-message'

interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
  model?: string
}

interface ModelOut {
  provider: string
  model_id: string
  display_name: string
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8420/api/v1'

export function ChatPanel({
  notebookId,
  systemPrompt,
}: {
  notebookId: string
  systemPrompt?: string
}) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [selectedModel, setSelectedModel] = useState<string>('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const { data: models = [] } = useQuery<ModelOut[]>({
    queryKey: ['models'],
    queryFn: () => apiGet('/models'),
  })

  // Set default model when models load
  useEffect(() => {
    if (models.length > 0 && !selectedModel) {
      setSelectedModel(models[0].model_id)
    }
  }, [models, selectedModel])

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 200) + 'px'
    }
  }, [input])

  const sendMessage = useCallback(async () => {
    if (!input.trim() || isStreaming || !selectedModel) return

    const userMessage: Message = { role: 'user', content: input.trim() }
    const allMessages = [...messages, userMessage]
    setMessages(allMessages)
    setInput('')
    setIsStreaming(true)

    // Prepare messages for API
    const apiMessages = systemPrompt
      ? [{ role: 'system', content: systemPrompt }, ...allMessages]
      : allMessages

    // Add empty assistant message that we'll stream into
    setMessages((prev) => [
      ...prev,
      { role: 'assistant', content: '', model: selectedModel },
    ])

    try {
      const response = await fetch(`${API_BASE}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          messages: apiMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          notebook_id: notebookId,
        }),
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) throw new Error('No response body')

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const text = decoder.decode(value, { stream: true })
        const lines = text.split('\n')

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6)

          try {
            const parsed = JSON.parse(data)
            if (parsed.error) {
              setMessages((prev) => {
                const updated = [...prev]
                updated[updated.length - 1] = {
                  ...updated[updated.length - 1],
                  content: `Error: ${parsed.error}`,
                }
                return updated
              })
              break
            }
            if (parsed.content) {
              setMessages((prev) => {
                const updated = [...prev]
                updated[updated.length - 1] = {
                  ...updated[updated.length - 1],
                  content: updated[updated.length - 1].content + parsed.content,
                }
                return updated
              })
            }
          } catch {
            // Skip unparseable lines
          }
        }
      }
    } catch (err) {
      setMessages((prev) => {
        const updated = [...prev]
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          content: `Error: ${err instanceof Error ? err.message : 'Unknown error'}`,
        }
        return updated
      })
    } finally {
      setIsStreaming(false)
    }
  }, [input, isStreaming, selectedModel, messages, notebookId, systemPrompt])

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-2">
              <p className="text-lg font-medium text-[var(--muted-foreground)]">
                Start a conversation
              </p>
              <p className="text-sm text-[var(--muted-foreground)]">
                {models.length === 0
                  ? 'Add API keys in Settings first'
                  : `Using ${models.find((m) => m.model_id === selectedModel)?.display_name || selectedModel}`}
              </p>
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <ChatMessage key={i} message={msg} />
        ))}

        {isStreaming && messages[messages.length - 1]?.content === '' && (
          <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Thinking...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="border-t border-[var(--border)] p-4">
        <div className="flex items-end gap-2 max-w-3xl mx-auto">
          <ModelSelector
            models={models}
            selected={selectedModel}
            onSelect={setSelectedModel}
          />
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage()
                }
              }}
              placeholder={
                models.length === 0
                  ? 'Configure API keys in Settings...'
                  : 'Type a message... (Enter to send, Shift+Enter for newline)'
              }
              disabled={models.length === 0}
              rows={1}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] resize-none focus:outline-none focus:ring-1 focus:ring-[var(--primary)] disabled:opacity-50"
            />
          </div>
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isStreaming || !selectedModel}
            className="p-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50 hover:opacity-90 transition-opacity"
          >
            {isStreaming ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
