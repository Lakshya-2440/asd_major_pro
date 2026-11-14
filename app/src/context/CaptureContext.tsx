import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

export interface CapturedImage {
  animalId: string
  image: Blob
}

interface CaptureContextValue {
  capture: CapturedImage | null
  setCapture: (capture: CapturedImage | null) => void
}

const CaptureContext = createContext<CaptureContextValue | null>(null)

// Holds the photo in memory between "take photo" and the preview step
export function CaptureProvider({ children }: { children: ReactNode }) {
  const [capture, setCapture] = useState<CapturedImage | null>(null)
  const value = useMemo(() => ({ capture, setCapture }), [capture])
  return <CaptureContext.Provider value={value}>{children}</CaptureContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCapture(): CaptureContextValue {
  const ctx = useContext(CaptureContext)
  if (!ctx) throw new Error('useCapture must be used inside <CaptureProvider>')
  return ctx
}