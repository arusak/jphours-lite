import { AppUpdateBanner } from '../components'
import type { Routine } from '../domain/routine'
import type { RoutineRepository } from '../services/persistence/routine-repository'
import type { RoutineCollectionController } from '../features/routine-collection/useRoutineCollection'
import { RoutineEditor } from '../features/routine-editor/RoutineEditor/RoutineEditor'
import { WelcomeScreen } from '../features/welcome/WelcomeScreen/WelcomeScreen'

/** App-level non-Session composition; no editor is mounted for an empty collection. */
export function RoutineWorkspace({
  repository,
  collectionActions,
  onStartSession,
}: {
  repository: RoutineRepository
  collectionActions: RoutineCollectionController
  onStartSession?(routine: Routine): void
}) {
  const { collection, initializationError, retryInitialization } = collectionActions
  if (!collection)
    return initializationError ? (
      <main>
        <p role="alert">Unable to open your routines. {initializationError}</p>
        <button onClick={retryInitialization}>Retry</button>
      </main>
    ) : (
      <p role="status">Opening your routines…</p>
    )

  if (collection.routines.length)
    return (
      <RoutineEditor
        repository={repository}
        collectionActions={collectionActions}
        onStartSession={onStartSession}
      />
    )
  const attempt = (operation: () => unknown) => () => {
    try {
      operation()
      return true
    } catch (cause) {
      collectionActions.reportError(cause)
      return false
    }
  }
  return (
    <>
      <AppUpdateBanner />
      <WelcomeScreen
        error={collectionActions.error}
        importDisabled={collectionActions.atRoutineLimit}
        onCreateEmpty={attempt(collectionActions.createNewRoutine)}
        onCreateRandom={attempt(collectionActions.createRandomRoutine)}
        onImport={(routine) => attempt(() => collectionActions.importRoutine(routine))()}
      />
    </>
  )
}
