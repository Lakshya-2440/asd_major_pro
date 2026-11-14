import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Camera, LoaderCircle } from 'lucide-react'
import GuidanceOverlay from '../components/GuidanceOverlay'
import { useCapture } from '../context/CaptureContext'
import { useDeviceOrientation } from '../hooks/useDeviceOrientation'

const PREVIEW_PATH = '/evaluations/preview'

export default function CaptureScreen() {
  const [params] = useSearchParams()
  const animalId = params.get('animalId')
  const navigate = useNavigate()
  const { setCapture } = useCapture()
  const { status, tilt, pitch, isLevel, requestPermission } = useDeviceOrientation()

  const videoRef = useRef<HTMLVideoElement>(null)
  const [camera, setCamera] = useState<'starting' | 'live' | 'failed'>('starting')
  const [override, setOverride] = useState(false)

  const canStream =
    typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
  const showFallback = !canStream || camera === 'failed'

  useEffect(() => {
    if (!animalId || !canStream) return

    let cancelled = false
    let stream: MediaStream | null = null

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((cameraStream) => {
        if (cancelled) {
          cameraStream.getTracks().forEach((track) => track.stop())
          return
        }

        stream = cameraStream
        if (videoRef.current) videoRef.current.srcObject = cameraStream
        setCamera('live')
      })
      .catch(() => {
        if (!cancelled) setCamera('failed')
      })

    return () => {
      cancelled = true
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [animalId, canStream])

  if (!animalId) {
    return (
      <section className="p-4">
        <h1 className="text-2xl font-extrabold">No animal selected</h1>
        <p className="mt-1 text-slate-700">
          Pick or register an animal before taking a photo.
        </p>
        <Link to="/animals/new" className="btn-primary mt-4 w-full">
          Find Animal
        </Link>
      </section>
    )
  }

  const finish = (image: Blob) => {
    setCapture({ animalId, image })
    navigate(PREVIEW_PATH)
  }

  const captureFrame = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    canvas.toBlob((blob) => blob && finish(blob), 'image/jpeg', 0.92)
  }

  const onFilePicked = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) finish(file)
  }

  const canCapture = camera === 'live' && (isLevel || override)

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-black pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-white">
      <header className="flex items-center gap-2 p-2">
        <Link
          to="/animals/new"
          aria-label="Back to animal lookup"
          className="flex min-h-touch min-w-touch items-center justify-center rounded-xl border-2 border-white"
        >
          <ArrowLeft aria-hidden="true" />
        </Link>
        <h1 className="text-lg font-bold">Capture side view</h1>
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        {showFallback ? (
          <div className="flex h-full flex-col justify-center gap-3 p-6 text-center">
            <p className="text-xl font-bold">
              {camera === 'failed'
                ? 'Camera access was blocked or is unavailable.'
                : 'Live camera is not supported in this browser.'}
            </p>
            <p>
              Use your phone&apos;s camera instead. Stand at the animal&apos;s side, keep
              the phone upright and level, and put the reference marker on the ground.
            </p>
            <p className="font-bold">
              Ensure all 4 hooves and full body are inside frame
            </p>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-contain"
            />
            {camera === 'starting' && (
              <div className="absolute inset-0 flex items-center justify-center gap-2 text-lg font-bold">
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                Starting camera…
              </div>
            )}
            {camera === 'live' && (
              <GuidanceOverlay
                tilt={tilt}
                pitch={pitch}
                isLevel={isLevel}
                overrideLevel={override}
                onToggleOverride={() =>
                  setOverride((currentOverride) => !currentOverride)
                }
              />
            )}
          </>
        )}
      </div>

      <footer className="space-y-3 p-4">
        {showFallback ? (
          <label className="btn-primary w-full cursor-pointer">
            <Camera aria-hidden="true" />
            Take Photo
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={onFilePicked}
              className="sr-only"
            />
          </label>
        ) : (
          <>
            {status === 'needs-permission' && (
              <button
                type="button"
                onClick={requestPermission}
                className="flex min-h-touch w-full items-center justify-center rounded-xl border-2 border-white font-bold"
              >
                Enable level sensor
              </button>
            )}
            {status === 'denied' && (
              <p className="text-center text-sm font-semibold">
                Level sensor blocked. Use the override below to capture.
              </p>
            )}

            <label className="flex min-h-touch cursor-pointer items-center gap-3 font-semibold">
              <input
                type="checkbox"
                checked={override}
                onChange={(event) => setOverride(event.target.checked)}
                className="h-6 w-6 accent-brand-600"
              />
              Override level check
            </label>

            <button
              type="button"
              onClick={captureFrame}
              disabled={!canCapture}
              aria-label="Capture photo"
              className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-white/20 active:bg-white/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="h-14 w-14 rounded-full bg-white" />
            </button>
          </>
        )}
      </footer>
    </div>
  )
}