'use client'

import { Bot, User } from 'lucide-react'

interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
  model?: string
}

export function ChatMessage({ message }: { message: Message }) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : ''}`}>
      {!isUser && (
        <div className="flex-shrink-0 w-7 h-7 rounded-full bg-[var(--accent)] flex items-center justify-center">
          <Bot className="w-4 h-4" />
        </div>
      )}

      <div
        className={`max-w-[80%] rounded-lg px-4 py-2.5 text-sm ${
          isUser
            ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
            : 'bg-[var(--muted)]'
        }`}
      >
        <div className="whitespace-pre-wrap break-words">{message.content}</div>
        {message.model && (
          <div
            className={`text-xs mt-1 ${
              isUser ? 'opacity-70' : 'text-[var(--muted-foreground)]'
            }`}
          >
            {message.model}
          </div>
        )}
      </div>

      {isUser && (
        <div className="flex-shrink-0 w-7 h-7 rounded-full bg-[var(--primary)] flex items-center justify-center">
          <User className="w-4 h-4 text-[var(--primary-foreground)]" />
        </div>
      )}
    </div>
  )
}
