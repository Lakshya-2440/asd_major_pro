import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import CaptureScreen from './CaptureScreen'

const mocks = vi.hoisted(() => ({
  setCapture: vi.fn(),
  requestPermission: vi.fn(),
  orientation: {
    status: 'unsupported' as string,
    tilt: null as number | null,
    pitch: null as number | null,
    isLevel: false,
  },
}))

vi.mock('../context/CaptureContext', () => ({
  useCapture: () => ({ setCapture: mocks.setCapture }),
}))

vi.mock('../hooks/useDeviceOrientation', () => ({
  useDeviceOrientation: () => ({
    ...mocks.orientation,
    requestPermission: mocks.requestPermission,
  }),
}))

const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(
  navigator,
  'mediaDevices',
)

function renderCapture(initialEntry = '/evaluations/capture?animalId=animal-123') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/evaluations/capture" element={<CaptureScreen />} />
        <Route path="/evaluations/preview" element={<p>Preview route</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('CaptureScreen', () => {
  beforeEach(() => {
    mocks.setCapture.mockReset()
    mocks.requestPermission.mockReset()

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    })
  })

  afterEach(() => {
    if (mediaDevicesDescriptor) {
      Object.defineProperty(navigator, 'mediaDevices', mediaDevicesDescriptor)
    } else {
      Reflect.deleteProperty(navigator, 'mediaDevices')
    }
  })

  it('asks the user to select an animal when no animal ID is provided', () => {
    renderCapture('/evaluations/capture')

    expect(screen.getByRole('heading', { name: 'No animal selected' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Find Animal' })).toHaveAttribute(
      'href',
      '/animals/new',
    )
  })

  it('lets the user upload a photo when live camera is unavailable', async () => {
    const user = userEvent.setup()
    renderCapture()

    expect(
      screen.getByText('Live camera is not supported in this browser.'),
    ).toBeInTheDocument()

    const photo = new File(['photo'], 'side-view.jpg', { type: 'image/jpeg' })
    await user.upload(screen.getByLabelText(/take photo/i), photo)

    expect(mocks.setCapture).toHaveBeenCalledWith({
      animalId: 'animal-123',
      image: photo,
    })
    expect(await screen.findByText('Preview route')).toBeInTheDocument()
  })

  it('falls back to photo upload when camera access is denied', async () => {
    const getUserMedia = vi.fn().mockRejectedValue(new Error('Permission denied'))

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    })

    renderCapture()

    expect(
      await screen.findByText('Camera access was blocked or is unavailable.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/take photo/i)).toBeInTheDocument()
  })
})