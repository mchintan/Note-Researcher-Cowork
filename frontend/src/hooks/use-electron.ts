import { useCallback, useEffect, useState } from 'react'
import { getElectronAPI, type ElectronAPI } from '@/lib/electron-api'

export function useElectron() {
  const [api, setApi] = useState<ElectronAPI | null>(null)

  useEffect(() => {
    setApi(getElectronAPI())
  }, [])

  const openFile = useCallback(async () => {
    return api?.openFile() ?? null
  }, [api])

  const saveFile = useCallback(
    async (data: string, defaultName: string) => {
      return api?.saveFile(data, defaultName) ?? null
    },
    [api]
  )

  return {
    isElectron: api !== null,
    api,
    openFile,
    saveFile,
  }
}
