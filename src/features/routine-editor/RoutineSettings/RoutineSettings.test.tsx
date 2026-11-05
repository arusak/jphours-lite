import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createRoutine } from '../../../domain/routine'
import { RoutineSettings } from './RoutineSettings'

function renderSettings() {
  const onUpdateSetting = vi.fn()
  render(
    <RoutineSettings
      routine={createRoutine({
        quickRestDurationSec: 30,
        warningLeadTimeSec: 0,
        metronomeSound: 'wood',
      })}
      onUpdateSetting={onUpdateSetting}
      onSoundChange={vi.fn()}
      onAlternateBeatToneChange={vi.fn()}
    />,
  )
  return { onUpdateSetting }
}

describe('RoutineSettings disclosure', () => {
  it('keeps the brief as the only disclosure toggle and retains focus across repeated toggles', () => {
    renderSettings()
    const brief = screen.getByRole('button', { name: /rest 30s.*cue off.*wood click/i })
    const panel = document.getElementById(brief.getAttribute('aria-controls')!)!
    expect(panel).toHaveAttribute('inert')
    expect(screen.queryByRole('button', { name: 'Increase Quick Rest' })).not.toBeInTheDocument()
    for (let index = 0; index < 3; index++) {
      fireEvent.click(brief)
      expect(brief).toHaveAttribute('aria-expanded', 'true')
      expect(brief).toHaveFocus()
      expect(screen.getByRole('button', { name: /rest 30s.*cue off/i })).toBe(brief)
      expect(screen.queryByRole('button', { name: 'Collapse settings' })).not.toBeInTheDocument()
      expect(panel).not.toHaveAttribute('inert')
      expect(screen.getByRole('button', { name: 'Increase Quick Rest' })).toBeInTheDocument()
      fireEvent.click(brief)
      expect(brief).toHaveFocus()
      expect(brief).toHaveAttribute('aria-expanded', 'false')
      expect(panel).toHaveAttribute('aria-hidden', 'true')
      expect(panel).toHaveAttribute('inert')
    }
  })

  it('uses short descriptions without changing the setting actions', () => {
    const { onUpdateSetting } = renderSettings()
    fireEvent.click(screen.getByRole('button', { name: /rest 30s.*cue off/i }))
    expect(screen.getByText('Rest between exercises')).toBeInTheDocument()
    expect(screen.getByText('Before step ends')).toBeInTheDocument()
    expect(screen.getByText('Metronome beat sound')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Increase Quick Rest' }))
    expect(onUpdateSetting).toHaveBeenCalledWith('quickRestDurationSec', 5)
    fireEvent.click(screen.getByRole('button', { name: /metronome sound/i }))
    expect(screen.getByRole('dialog', { name: 'Metronome sound' })).toBeInTheDocument()
  })
})
