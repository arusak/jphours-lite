import { useEffect, useMemo, useState } from 'react'
import type { MetronomeSound } from '../config/practice-config'
import type { Routine } from '../domain/routine'
import { RoutineWorkspace } from './RoutineWorkspace'
import { useRoutineCollection } from '../features/routine-collection/useRoutineCollection'
import { SessionPlayer } from '../features/session-player/SessionPlayer/SessionPlayer'
import { AudioController } from '../services/audio'
import { LocalStorageRoutineRepository } from '../services/persistence/routine-repository'
import styles from './App.module.css'

export function App() {
  const repository = useMemo(() => new LocalStorageRoutineRepository(), [])
  const audio = useMemo(() => new AudioController(), [])
  const [activeRoutine, setActiveRoutine] = useState<Routine | null>(null)
  const collectionActions = useRoutineCollection(repository)

  useEffect(() => () => audio.dispose(), [audio])

  const startSession = (routine: Routine) => {
    void audio.ensureRunning()
    setActiveRoutine(routine)
  }

  const exitSession = () => {
    audio.dispose()
    setActiveRoutine(null)
  }

  const saveSessionTempo = (sourceExerciseId: string, tempoBpm: number) => {
    if (!activeRoutine) return
    const persisted = repository.load(activeRoutine.id)
    const updated = {
      ...persisted,
      entries: persisted.entries.map((entry) =>
        entry.kind === 'exercise' && entry.id === sourceExerciseId ? { ...entry, tempoBpm } : entry,
      ),
      updatedAt: new Date().toISOString(),
    }
    repository.save(updated)
  }
  const saveSessionMetronomeSound = (metronomeSound: MetronomeSound) => {
    if (!activeRoutine) return
    const persisted = repository.load(activeRoutine.id)
    repository.save({ ...persisted, metronomeSound, updatedAt: new Date().toISOString() })
  }
  const saveSessionAlternateBeatTone = (alternateBeatTone: boolean) => {
    if (!activeRoutine) return
    const persisted = repository.load(activeRoutine.id)
    repository.save({ ...persisted, alternateBeatTone, updatedAt: new Date().toISOString() })
  }
  return (
    <div className={styles.appShell}>
      {activeRoutine ? (
        <SessionPlayer
          routine={activeRoutine}
          audio={audio}
          onExit={exitSession}
          onSaveTempo={saveSessionTempo}
          onSaveMetronomeSound={saveSessionMetronomeSound}
          onSaveAlternateBeatTone={saveSessionAlternateBeatTone}
        />
      ) : (
        <RoutineWorkspace
          repository={repository}
          collectionActions={collectionActions}
          onStartSession={startSession}
        />
      )}
    </div>
  )
}
