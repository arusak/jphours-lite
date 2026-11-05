---
id: app-screen-composition
type: module-design
status: draft
title: App screen composition and ownership
---

## Responsibility

App owns repository and audio lifetimes and composes mutually exclusive Welcome, Routine Editor, and Session Player screens. Screen changes do not create URLs or browser-history entries. Startup restoration records selected-Routine access once, including under React StrictMode; restoration failure blocks the workspace until retry succeeds.

## Boundary

The collection feature owns collection initialization, selection, creation, import persistence, deletion, capacity, and storage feedback. Welcome and the editor share those operations; welcome never initializes the editor hook. Shared Routine file controls belong to the collection feature, not editor presentation.

The editor owns the editable Routine, validation, sheets, and debounced saves. It flushes pending edits before collection transitions or Session start and cancels stale scheduled writes when adopting a persisted replacement. Final deletion can therefore unmount the editor without recreating the deleted Routine. Welcome creation/import failures leave welcome visible; a successful persisted addition opens the editor.

The collection controller survives Sessions, but the editor does not. On returning from a Session, the editor reloads the persisted selected Routine so Session-saved settings are reflected rather than replaced by an older collection snapshot. Session persistence remains scoped to the captured source Routine.

Newly mounted welcome/editor screens focus their headings. Import preview and confirmation remain shared behavior; welcome's centered Import action does not change drawer file controls. Entry policy and update acceptance are recorded in [ADR 0010](../../docs/adr/0010-empty-collection-and-random-routines.md) and [ADR 0006](../../docs/adr/0006-controlled-pwa-updates.md).
