import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { calcPitch, useDeviceOrientation } from './useDeviceOrientation'

function fire(beta: number | null, gamma: number | null) {
  const event = new Event('deviceorientation')
  Object.assign(event, { beta, gamma })
  act(() => {
    window.dispatchEvent(event)
  })
}

describe('calcPitch', () => {
  it('is 0 when the phone is upright in portrait or landscape', () => {
    expect(calcPitch(90, 0)).toBeCloseTo(0)
    expect(calcPitch(0, 90)).toBeCloseTo(0)
    expect(calcPitch(0, -90)).toBeCloseTo(0)
  })

  it('is -90 when the phone lies flat (camera facing the ground)', () => {
    expect(calcPitch(0, 0)).toBeCloseTo(-90)
  })

  it('is positive when aimed up and negative when aimed down', () => {
    expect(calcPitch(100, 0)).toBeCloseTo(10)
    expect(calcPitch(80, 0)).toBeCloseTo(-10)
  })
})

describe('useDeviceOrientation', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('has no reading and is not level until the sensor reports', () => {
    vi.stubGlobal('DeviceOrientationEvent', class {})
    const { result } = renderHook(() => useDeviceOrientation())

    expect(result.current.tilt).toBeNull()
    expect(result.current.isLevel).toBe(false)
  })

  it('is level within ±5° and not level beyond it', () => {
    vi.stubGlobal('DeviceOrientationEvent', class {})
    const { result } = renderHook(() => useDeviceOrientation())

    fire(90, 0)
    expect(result.current.isLevel).toBe(true)

    fire(95, 0) // 5° up: still level
    expect(result.current.isLevel).toBe(true)

    fire(96, 0) // 6° up
    expect(result.current.isLevel).toBe(false)
    expect(result.current.tilt).toBeCloseTo(6)
    expect(result.current.pitch).toBeCloseTo(6)

    fire(82, 0) // 8° down
    expect(result.current.isLevel).toBe(false)
    expect(result.current.pitch).toBeCloseTo(-8)
  })

  it('treats null angles (desktop browsers) as no sensor', () => {
    vi.stubGlobal('DeviceOrientationEvent', class {})
    const { result } = renderHook(() => useDeviceOrientation())

    fire(90, 0)
    fire(null, null)

    expect(result.current.tilt).toBeNull()
    expect(result.current.isLevel).toBe(false)
  })

  it('reports unsupported when the browser has no orientation API', () => {
    vi.stubGlobal('DeviceOrientationEvent', undefined)
    const { result } = renderHook(() => useDeviceOrientation())

    expect(result.current.status).toBe('unsupported')
  })

  it('waits for iOS permission before listening', async () => {
    const requestPermission = vi.fn().mockResolvedValue('granted')
    vi.stubGlobal('DeviceOrientationEvent', class { static requestPermission = requestPermission })
    const { result } = renderHook(() => useDeviceOrientation())
    expect(result.current.status).toBe('needs-permission')

    fire(90, 0) // ignored: not listening yet
    expect(result.current.tilt).toBeNull()

    await act(async () => {
      await result.current.requestPermission()
    })
    expect(result.current.status).toBe('listening')

    fire(90, 0)
    expect(result.current.isLevel).toBe(true)
  })

  it('reports denied when iOS permission is refused', async () => {
    const requestPermission = vi.fn().mockResolvedValue('denied')
    vi.stubGlobal('DeviceOrientationEvent', class { static requestPermission = requestPermission })
    const { result } = renderHook(() => useDeviceOrientation())

    await act(async () => {
      await result.current.requestPermission()
    })

    expect(result.current.status).toBe('denied')
  })
})