import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createExercise, createRoutine, type Routine } from '../domain/routine'
import {
  LocalStorageRoutineRepository,
  ROUTINES_STORAGE_KEY,
} from '../services/persistence/routine-repository'
import { serializeRoutineFile } from '../services/routine-files/routine-file'
import { App } from './App'

const { update } = vi.hoisted(() => ({ update: vi.fn(async () => {}) }))
vi.mock('../services/platform/RegistrationContext', () => ({
  useRegistation: () => ({ updateAvailable: true, update }),
}))
vi.mock('../services/audio', () => ({
  AudioController: class {
    ensureRunning = vi.fn(async () => true)
    dispose = vi.fn()
  },
}))
vi.mock('../features/session-player/SessionPlayer/SessionPlayer', () => ({
  SessionPlayer: ({
    routine,
    onExit,
    onSaveTempo,
  }: {
    routine: Routine
    onExit(): void
    onSaveTempo(id: string, tempo: number): void
  }) => (
    <>
      <button onClick={() => onSaveTempo(routine.entries[0]!.id, 91)}>Save session tempo</button>
      <button onClick={onExit}>Exit session</button>
    </>
  ),
}))

const welcomeName = 'Welcome! Make time for your practice.'
const repository = () => new LocalStorageRoutineRepository()

async function previewImport(name = 'Imported Routine') {
  fireEvent.click(screen.getByRole('button', { name: 'Import routine' }))
  fireEvent.change(screen.getByLabelText('Choose Routine file'), {
    target: {
      files: [
        {
          size: 1000,
          text: async () => serializeRoutineFile(createRoutine({ name })),
        },
      ],
    },
  })
  return screen.findByRole('dialog', { name: 'Import Routine' })
}

function deleteSelected(name: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Routines' }))
  fireEvent.click(screen.getByRole('button', { name: `Delete routine ${name}` }))
  fireEvent.keyDown(screen.getByRole('slider', { name: 'Slide to delete the routine' }), {
    key: 'End',
  })
}

describe('App screen boundaries', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('opens standalone welcome under StrictMode, then opens the persisted Routine without changing history', () => {
    const push = vi.spyOn(history, 'pushState')
    const replace = vi.spyOn(history, 'replaceState')
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
    expect(screen.getByRole('heading', { name: welcomeName })).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Routines' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Start session' })).not.toBeInTheDocument()
    expect(repository().loadCollection().routines).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: 'Create empty routine' }))

    expect(screen.queryByRole('heading', { name: welcomeName })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'New routine', level: 1 })).toHaveFocus()
    expect(repository().load().name).toBe('New routine')
    expect(push).not.toHaveBeenCalled()
    expect(replace).not.toHaveBeenCalled()
  })

  it('opens a saved Routine directly and reloads Session-saved settings when returning to the editor', () => {
    const routine = createRoutine({
      name: 'Saved Routine',
      entries: [createExercise({ title: 'Scales' })],
    })
    repository().add(routine)
    render(<App />)
    expect(screen.queryByRole('heading', { name: welcomeName })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Saved Routine', level: 1 })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Start session' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save session tempo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Exit session' }))
    fireEvent.click(screen.getByRole('button', { name: 'Edit Scales' }))
    expect(
      within(screen.getByRole('dialog', { name: 'Edit exercise' })).getByDisplayValue('91'),
    ).toHaveAttribute('type', 'number')
    expect(repository().load().entries[0]).toMatchObject({ tempoBpm: 91 })
  })

  it('keeps welcome after a creation write fails and allows a retry', () => {
    render(<App />)
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('Storage full')
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create empty routine' }))
    expect(screen.getByRole('heading', { name: welcomeName })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Storage full')
    expect(repository().loadCollection().routines).toHaveLength(0)
    set.mockRestore()
    fireEvent.click(screen.getByRole('button', { name: 'Create empty routine' }))
    expect(screen.getByRole('heading', { name: 'New routine', level: 1 })).toHaveFocus()
    expect(screen.queryByText(/Storage full/)).not.toBeInTheDocument()
  })

  it('keeps welcome on import cancellation without persisting the preview', async () => {
    render(<App />)
    const preview = await previewImport()
    expect(repository().loadCollection().routines).toHaveLength(0)
    fireEvent.keyDown(preview, { key: 'Escape' })
    fireEvent.animationEnd(preview)
    expect(screen.getByRole('heading', { name: welcomeName })).toBeInTheDocument()
    expect(repository().loadCollection().routines).toHaveLength(0)
  })

  it('keeps welcome and the import preview after a failed confirmation, then opens the saved import on retry', async () => {
    render(<App />)
    const preview = await previewImport()
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('Storage full')
    })
    fireEvent.click(within(preview).getByRole('button', { name: 'Add routine' }))
    expect(screen.getByRole('heading', { name: welcomeName })).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Import Routine' })).toBeInTheDocument()
    expect(repository().loadCollection().routines).toHaveLength(0)
    set.mockRestore()
    fireEvent.click(within(preview).getByRole('button', { name: 'Add routine' }))
    expect(screen.getByRole('heading', { name: 'Imported Routine', level: 1 })).toHaveFocus()
    expect(repository().loadCollection().routines).toHaveLength(1)
  })

  it('returns to welcome on final deletion without resurrecting a pending edit', () => {
    repository().add(createRoutine({ name: 'Last Routine' }))
    vi.useFakeTimers()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit routine name' }))
    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Edited Routine' } })
    fireEvent.click(screen.getByRole('button', { name: /^confirm$/i }))
    const sheet = screen.getByRole('dialog')
    fireEvent.animationEnd(sheet)
    deleteSelected('Edited Routine')
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByRole('heading', { name: welcomeName })).toHaveFocus()
    expect(repository().loadCollection().routines).toHaveLength(0)
    expect(JSON.parse(localStorage.getItem(ROUTINES_STORAGE_KEY)!)).toMatchObject({
      selectedRoutineId: null,
      routines: [],
    })
  })

  it('offers updates on welcome and editor but not during a Session', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Update' }))
    expect(update).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Create empty routine' }))
    expect(
      screen.getByRole('complementary', { name: 'Application update available' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Start session' }))
    expect(screen.queryByRole('button', { name: 'Update' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Exit session' }))
    expect(screen.getByRole('button', { name: 'Update' })).toBeInTheDocument()
  })
})
