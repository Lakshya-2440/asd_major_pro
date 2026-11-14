import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import GuidanceOverlay from './GuidanceOverlay'

describe('GuidanceOverlay', () => {
  it('displays the ready indicator when the phone is level', () => {
    render(
      <GuidanceOverlay
        tilt={1}
        pitch={1}
        isLevel={true}
        overrideLevel={false}
        onToggleOverride={vi.fn()}
      />,
    )

    expect(screen.getByText('Camera Level & Ready')).toBeInTheDocument()
  })

  it('displays a tilt warning when the phone is not level', () => {
    render(
      <GuidanceOverlay
        tilt={12}
        pitch={12}
        isLevel={false}
        overrideLevel={false}
        onToggleOverride={vi.fn()}
      />,
    )

    expect(
      screen.getByText('Tilt camera perpendicular to ground'),
    ).toBeInTheDocument()
  })

  it('allows toggling the level-check override', () => {
    const handleToggle = vi.fn()

    render(
      <GuidanceOverlay
        tilt={15}
        pitch={15}
        isLevel={false}
        overrideLevel={false}
        onToggleOverride={handleToggle}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /bypass level check/i }))
    expect(handleToggle).toHaveBeenCalledTimes(1)
  })
})