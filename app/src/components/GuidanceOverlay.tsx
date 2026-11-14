import { LEVEL_TOLERANCE_DEG } from '../hooks/useDeviceOrientation'

interface Props {
  tilt: number | null
  pitch: number | null
  isLevel: boolean
  overrideLevel: boolean
  onToggleOverride: () => void
}

const RANGE_DEG = 15

const TONES = {
  green: { banner: 'bg-green-700', bubble: 'bg-green-500' },
  red: { banner: 'bg-red-700', bubble: 'bg-red-500' },
  gray: { banner: 'bg-slate-700', bubble: 'bg-slate-400' },
} as const

export default function GuidanceOverlay({
  tilt,
  pitch,
  isLevel,
  overrideLevel,
  onToggleOverride,
}: Props) {
  const tone =
    tilt === null ? TONES.gray : isLevel || overrideLevel ? TONES.green : TONES.red

  const clampedPitch = Math.max(-RANGE_DEG, Math.min(RANGE_DEG, pitch ?? 0))
  const bubbleTop = 50 - (clampedPitch / RANGE_DEG) * 46
  const zoneHeight = (LEVEL_TOLERANCE_DEG / RANGE_DEG) * 100

  return (
    <div className="pointer-events-none absolute inset-0">
      <div
        role="status"
        className={`absolute inset-x-3 top-3 flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-lg font-extrabold text-white ${tone.banner}`}
      >
        <span>
          {overrideLevel
            ? 'Level check bypassed'
            : tilt === null
              ? 'Level sensor unavailable'
              : isLevel
                ? 'Camera Level & Ready'
                : 'Tilt camera perpendicular to ground'}
        </span>
        {tilt !== null && !isLevel && (
          <span className="shrink-0 tabular-nums">{Math.round(tilt)}° off</span>
        )}
      </div>

      <svg
        viewBox="0 0 400 320"
        preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <line
          x1="10"
          y1="248"
          x2="390"
          y2="248"
          stroke="white"
          strokeOpacity="0.7"
          strokeWidth="2"
          strokeDasharray="6 6"
        />

        <g
          fill="white"
          fillOpacity="0.1"
          stroke="white"
          strokeOpacity="0.9"
          strokeWidth="3"
          strokeLinejoin="round"
        >
          <path
            d="M206 166 L208 246 L230 246 L228 166 Z"
            fillOpacity="0.05"
            strokeOpacity="0.55"
          />
          <path
            d="M270 176 L272 246 L294 246 L292 178 Z"
            fillOpacity="0.05"
            strokeOpacity="0.55"
          />
          <path d="M336 92 C348 106 352 146 350 198 L344 198 C344 148 342 114 334 100 Z" />
          <path d="M30 156 C22 154 20 144 26 138 C40 124 58 102 80 90 L90 76 L102 90 C114 92 128 90 142 84 C152 80 162 80 174 82 C214 86 256 82 296 78 C316 76 330 80 338 92 C344 122 340 154 330 184 L328 248 L306 248 L308 200 C306 188 300 178 292 170 C292 184 280 188 272 180 C264 172 252 168 238 168 C222 170 206 170 194 168 L192 198 L194 248 L170 248 L170 200 C168 186 162 176 154 168 C142 166 132 156 122 144 C110 134 96 134 84 138 C66 144 48 156 30 156 Z" />
        </g>

        <polygon
          points="160,262 240,262 252,308 148,308"
          fill="#fde047"
          fillOpacity="0.15"
          stroke="#fde047"
          strokeWidth="3"
          strokeDasharray="8 5"
        />
        <text
          x="200"
          y="291"
          textAnchor="middle"
          fontSize="14"
          fontWeight="700"
          fill="#fef08a"
        >
          Marker here
        </text>
      </svg>

      <div
        aria-hidden="true"
        className="absolute right-3 top-1/2 h-48 w-9 -translate-y-1/2 rounded-full border-2 border-white bg-black/50"
      >
        <div
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-y-2 border-white/80"
          style={{ height: `${zoneHeight}%` }}
        />
        <div
          className={`absolute left-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white transition-[top] duration-100 ${tone.bubble}`}
          style={{ top: `${bubbleTop}%` }}
        />
      </div>

      <button
        type="button"
        aria-pressed={overrideLevel}
        onClick={onToggleOverride}
        className="pointer-events-auto absolute bottom-20 left-1/2 -translate-x-1/2 rounded-xl border-2 border-white bg-slate-900/90 px-4 py-2 text-sm font-bold text-white"
      >
        {overrideLevel ? 'Disable Level Check Override' : 'Bypass Level Check'}
      </button>

      <p className="absolute inset-x-3 bottom-3 rounded-xl bg-black/70 px-4 py-3 text-center text-base font-bold text-white">
        Ensure all 4 hooves and full body are inside frame
      </p>
    </div>
  )
}