import type { Metadata } from 'next'
import './globals.css'
import { QueryProvider } from '@/components/providers/query-provider'

export const metadata: Metadata = {
  title: 'Note Researcher Cowork',
  description: 'AI-powered research notebook with deep research, deck creation, and co-work capabilities',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>
          <div className="flex flex-col min-h-screen">
            <header className="titlebar-drag h-10 flex items-center px-20 border-b border-[var(--border)] bg-[var(--background)]">
              <h1 className="text-sm font-semibold titlebar-no-drag">
                Note Researcher Cowork
              </h1>
            </header>
            <main className="flex-1">
              {children}
            </main>
          </div>
        </QueryProvider>
      </body>
    </html>
  )
}
