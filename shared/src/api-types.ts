export interface HealthResponse {
  status: string
  version: string
}

export interface ApiError {
  detail: string
  status_code: number
}

export interface Project {
  id: string
  name: string
  description: string
  created_at: string
  updated_at: string
}

export interface Notebook {
  id: string
  project_id: string
  name: string
  description: string
  system_prompt: string
  created_at: string
  updated_at: string
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
  model?: string
}

export interface ChatStreamRequest {
  model: string
  messages: ChatMessage[]
  notebook_id?: string
}
