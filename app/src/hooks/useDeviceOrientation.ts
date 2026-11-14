import { useCallback, useEffect, useState } from 'react'

// The camera must point within this many degrees of horizontal
export const LEVEL_TOLERANCE_DEG = 5

type SensorStatus = 'unsupported' | 'needs-permission' | 'denied' | 'listening'

// iOS 13+ exposes a static requestPermission() that must be called from a tap
type PermissionApi = { requestPermission?: () => Promise<'granted' | 'denied'> }

function getPermissionApi(): PermissionApi | null {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return null
  return (window.DeviceOrientationEvent as unknown as PermissionApi | undefined) ?? null
}

function initialStatus(): SensorStatus {
  const api = getPermissionApi()
  if (!api) return 'unsupported'
  return typeof api.requestPermission === 'function' ? 'needs-permission' : 'listening'
}

/**
 * Angle of the camera axis above (+) or below (-) the horizon, in degrees.
 * 0 = phone held upright and the camera looking straight ahead, in portrait
 * or landscape. Computed from the vertical component of the screen normal,
 * which is cos(beta) * cos(gamma); the back camera looks the opposite way.
 */
export function calcPitch(beta: number, gamma: number): number {
  const rad = Math.PI / 180
  const up = -Math.cos(beta * rad) * Math.cos(gamma * rad)
  return Math.asin(Math.max(-1, Math.min(1, up))) / rad
}

export function useDeviceOrientation(toleranceDeg = LEVEL_TOLERANCE_DEG) {
  const [status, setStatus] = useState<SensorStatus>(initialStatus)
  const [pitch, setPitch] = useState<number | null>(null)

  useEffect(() => {
    if (status !== 'listening') return

    function onOrientation(e: DeviceOrientationEvent) {
      // Desktop browsers fire one event with null angles
      if (typeof e.beta !== 'number' || typeof e.gamma !== 'number') {
        setPitch(null)
        return
      }
      // Round to 0.5° so sensor noise doesn't re-render 60 times a second.
      // "|| 0" turns -0 into 0.
      setPitch(Math.round(calcPitch(e.beta, e.gamma) * 2) / 2 || 0)
    }

    window.addEventListener('deviceorientation', onOrientation)
    return () => window.removeEventListener('deviceorientation', onOrientation)
  }, [status])

  const requestPermission = useCallback(async () => {
    const api = getPermissionApi()
    if (typeof api?.requestPermission !== 'function') return
    try {
      setStatus((await api.requestPermission()) === 'granted' ? 'listening' : 'denied')
    } catch {
      setStatus('denied')
    }
  }, [])

  const tilt = pitch === null ? null : Math.abs(pitch)

  return {
    status,
    pitch, // signed: > 0 camera aimed up, < 0 aimed down
    tilt, // always >= 0, degrees away from level
    isLevel: tilt !== null && tilt <= toleranceDeg,
    requestPermission,
  }
}