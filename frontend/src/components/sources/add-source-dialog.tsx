'use client'

import { useCallback, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { FileText, Globe, Loader2, Upload, Video, X } from 'lucide-react'

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8420/api/v1'

type SourceTab = 'url' | 'file' | 'text'

export function AddSourceDialog({
  notebookId,
  onClose,
}: {
  notebookId: string
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [activeTab, setActiveTab] = useState<SourceTab>('url')
  const [url, setUrl] = useState('')
  const [textContent, setTextContent] = useState('')
  const [textTitle, setTextTitle] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const detectSourceType = (url: string): string => {
    if (/youtube\.com|youtu\.be/.test(url)) return 'youtube'
    if (/\.pdf(\?|$)/i.test(url)) return 'pdf'
    return 'web'
  }

  const handleSubmitUrl = useCallback(async () => {
    if (!url.trim()) return
    setIsSubmitting(true)

    const sourceType = detectSourceType(url)
    const form = new FormData()
    form.append('notebook_id', notebookId)
    form.append('source_type', sourceType)
    form.append('uri', url.trim())
    form.append('title', '')

    try {
      await fetch(`${API_BASE}/sources`, { method: 'POST', body: form })
      queryClient.invalidateQueries({ queryKey: ['sources', notebookId] })
      onClose()
    } catch (err) {
      console.error('Failed to add source:', err)
    } finally {
      setIsSubmitting(false)
    }
  }, [url, notebookId, queryClient, onClose])

  const handleSubmitFile = useCallback(async () => {
    if (!selectedFile) return
    setIsSubmitting(true)

    const form = new FormData()
    form.append('notebook_id', notebookId)
    form.append('source_type', 'local_file')
    form.append('title', selectedFile.name)
    form.append('uri', '')
    form.append('file', selectedFile)

    try {
      await fetch(`${API_BASE}/sources`, { method: 'POST', body: form })
      queryClient.invalidateQueries({ queryKey: ['sources', notebookId] })
      onClose()
    } catch (err) {
      console.error('Failed to upload file:', err)
    } finally {
      setIsSubmitting(false)
    }
  }, [selectedFile, notebookId, queryClient, onClose])

  const handleSubmitText = useCallback(async () => {
    if (!textContent.trim()) return
    setIsSubmitting(true)

    const form = new FormData()
    form.append('notebook_id', notebookId)
    form.append('source_type', 'text')
    form.append('title', textTitle.trim() || 'Text Note')
    form.append('uri', textContent.trim())

    try {
      await fetch(`${API_BASE}/sources`, { method: 'POST', body: form })
      queryClient.invalidateQueries({ queryKey: ['sources', notebookId] })
      onClose()
    } catch (err) {
      console.error('Failed to add text source:', err)
    } finally {
      setIsSubmitting(false)
    }
  }, [textContent, textTitle, notebookId, queryClient, onClose])

  const tabs: { id: SourceTab; label: string; icon: React.ReactNode }[] = [
    { id: 'url', label: 'URL', icon: <Globe className="w-4 h-4" /> },
    { id: 'file', label: 'Upload', icon: <Upload className="w-4 h-4" /> },
    { id: 'text', label: 'Text', icon: <FileText className="w-4 h-4" /> },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-[var(--background)] border border-[var(--border)] rounded-lg w-full max-w-md shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
          <h3 className="font-semibold">Add Source</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-[var(--muted)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[var(--border)]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-b-2 border-[var(--primary)] text-[var(--foreground)]'
                  : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          {activeTab === 'url' && (
            <>
              <p className="text-xs text-[var(--muted-foreground)]">
                Paste a web page URL, YouTube link, or PDF URL.
              </p>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                autoFocus
                className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSubmitUrl()
                }}
              />
              {url && (
                <div className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                  {detectSourceType(url) === 'youtube' && (
                    <>
                      <Video className="w-3 h-3" /> YouTube transcript
                    </>
                  )}
                  {detectSourceType(url) === 'pdf' && (
                    <>
                      <FileText className="w-3 h-3" /> PDF document
                    </>
                  )}
                  {detectSourceType(url) === 'web' && (
                    <>
                      <Globe className="w-3 h-3" /> Web page
                    </>
                  )}
                </div>
              )}
              <button
                onClick={handleSubmitUrl}
                disabled={!url.trim() || isSubmitting}
                className="w-full py-2 text-sm font-medium rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50 hover:opacity-90 transition-opacity"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                ) : (
                  'Add Source'
                )}
              </button>
            </>
          )}

          {activeTab === 'file' && (
            <>
              <p className="text-xs text-[var(--muted-foreground)]">
                Upload a PDF, text file, DOCX, or other document.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.docx,.csv,.json,.py,.js,.ts,.html,.css"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-8 border-2 border-dashed border-[var(--border)] rounded-lg text-center hover:border-[var(--primary)] hover:bg-[var(--muted)] transition-colors"
              >
                {selectedFile ? (
                  <div className="space-y-1">
                    <FileText className="w-6 h-6 mx-auto text-[var(--primary)]" />
                    <p className="text-sm font-medium">{selectedFile.name}</p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Upload className="w-6 h-6 mx-auto text-[var(--muted-foreground)]" />
                    <p className="text-sm text-[var(--muted-foreground)]">
                      Click to select a file
                    </p>
                  </div>
                )}
              </button>
              <button
                onClick={handleSubmitFile}
                disabled={!selectedFile || isSubmitting}
                className="w-full py-2 text-sm font-medium rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50 hover:opacity-90 transition-opacity"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                ) : (
                  'Upload & Process'
                )}
              </button>
            </>
          )}

          {activeTab === 'text' && (
            <>
              <p className="text-xs text-[var(--muted-foreground)]">
                Paste text content directly as a source.
              </p>
              <input
                type="text"
                value={textTitle}
                onChange={(e) => setTextTitle(e.target.value)}
                placeholder="Title (optional)"
                className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
              <textarea
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                placeholder="Paste your text here..."
                rows={6}
                className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] resize-none focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
              <button
                onClick={handleSubmitText}
                disabled={!textContent.trim() || isSubmitting}
                className="w-full py-2 text-sm font-medium rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50 hover:opacity-90 transition-opacity"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                ) : (
                  'Add Text Source'
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
