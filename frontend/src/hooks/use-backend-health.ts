import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api-client'

interface HealthResponse {
  status: string
  version: string
}

export function useBackendHealth() {
  return useQuery<HealthResponse>({
    queryKey: ['health'],
    queryFn: () => apiGet<HealthResponse>('/health'),
    refetchInterval: 30000,
    retry: 3,
    retryDelay: 2000,
  })
}
