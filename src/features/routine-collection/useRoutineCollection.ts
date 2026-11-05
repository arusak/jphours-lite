import { useEffect, useRef, useState } from 'react'
import type { Routine } from '../../domain/routine'
import { normalizeRoutineName } from '../../domain/name-normalization'
import {
  ROUTINE_MAX_COUNT,
  type RoutineCollection,
  type RoutineRepository,
} from '../../services/persistence/routine-repository'
import { createBlankRoutine, createRandomRoutine } from './routine-creation'

export function useRoutineCollection(repository: RoutineRepository) {
  const [collection, setCollection] = useState<RoutineCollection | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [initializationError, setInitializationError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const attempted = useRef<number | null>(null)
  const reportError = (cause: unknown) =>
    setError(
      `Could not save routines. Check browser storage and retry. ${cause instanceof Error ? cause.message : ''}`,
    )

  useEffect(() => {
    if (attempted.current === attempt) return
    attempted.current = attempt
    try {
      const next = repository.loadCollection()
      if (next.selectedRoutineId) repository.select(next.selectedRoutineId)
      setCollection(next)
      setInitializationError(null)
    } catch (cause) {
      setInitializationError(
        cause instanceof Error ? cause.message : 'Your routines could not be opened.',
      )
    }
  }, [repository, attempt])

  // The editor wraps these operations with its own flush/adopt boundary.
  const mutate = (operation: () => RoutineCollection) => {
    setError(null)
    const next = operation()
    setCollection(next)
    return next
  }
  const selectRoutine = (id: string) =>
    mutate(() => {
      const previous = repository.loadCollection()
      const selected = repository.select(id)
      try {
        return repository.loadCollection()
      } catch (cause) {
        reportError(cause)
        return {
          ...previous,
          selectedRoutineId: id,
          routines: previous.routines.map((item) =>
            item.routine.id === id
              ? { routine: selected, lastAccessedAt: new Date().toISOString() }
              : item,
          ),
        }
      }
    })
  const createNewRoutine = () =>
    mutate(() => {
      const names = new Set(
        repository.loadCollection().routines.map((item) => normalizeRoutineName(item.routine.name)),
      )
      let name = 'New routine'
      for (let number = 2; names.has(name); number++) name = `New routine ${number}`
      return repository.add(createBlankRoutine(name))
    })
  return {
    collection,
    error,
    initializationError,
    retryInitialization: () => setAttempt((current) => current + 1),
    reportError,
    clearError: () => setError(null),
    atRoutineLimit: (collection?.routines.length ?? 0) >= ROUTINE_MAX_COUNT,
    selectRoutine,
    createNewRoutine,
    createRandomRoutine: () => mutate(() => repository.add(createRandomRoutine())),
    importRoutine: (routine: Routine) => mutate(() => repository.add(routine)),
    deleteRoutine: (id: string) => mutate(() => repository.remove(id)),
    refreshCollection: () => mutate(() => repository.loadCollection()),
  }
}

export type RoutineCollectionController = ReturnType<typeof useRoutineCollection>
