export interface ElectronAPI {
  openFile: () => Promise<string | null>
  saveFile: (data: string, defaultName: string) => Promise<string | null>
  getAppVersion: () => Promise<string>
  getPlatform: () => string
  minimize: () => void
  maximize: () => void
  close: () => void
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI
  }
}

export function getElectronAPI(): ElectronAPI | null {
  if (typeof window !== 'undefined' && window.electronAPI) {
    return window.electronAPI
  }
  return null
}

export function isElectron(): boolean {
  return getElectronAPI() !== null
}
