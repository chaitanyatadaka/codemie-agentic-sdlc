# Development Report — CS-1 Allow users to edit existing tasks

**Document version:** 1.0  
**Story ID:** CS-1  
**Story title:** Allow users to edit existing tasks  
**Branch:** `feature/CS-1-edit-existing-tasks`  
**Initial implementation commit:** `0162b34596c50d9efc02c150bcb467aeedbc33ff`  
**Final commit (HEAD):** `0cc7c8918b7d33524b0049dbd3efdfc5bbd71b72`  
**Date:** 2026-11-27

---

## 1. Implementation summary

Implemented inline task editing for the Daylight to-do app. Changes are confined to `app.js` and `styles.css`.

### Files changed

| File | Net change | Description |
|------|-----------|-------------|
| `app.js` | +168 / -15 | Edit state, validation, UI controls, keyboard shortcuts, filter guard, accessibility |
| `styles.css` | +79 | `.edit-input`, `.edit-button`, `.save-button`, `.cancel-edit-button` styles |

---

## 2. Tasks completed vs. implementation plan

| Task ID | Description | Status | Notes |
|---------|-------------|--------|-------|
| P-STATE-001 | Add `editingTaskId` + `editingDraftText` module-level state | DONE | |
| P-STATE-002 | `saveEdit()` — validate, update text, persist, re-render | DONE | |
| P-STATE-003 | `cancelEdit()` — discard draft, re-render | DONE | |
| P-STATE-004 | Invariants: `id`/`completed` unchanged, no duplicates | DONE | Update uses `{ ...t, text }` spread |
| P-UI-001 | Edit button per row (view mode) | DONE | |
| P-UI-002 | Render edit-mode row: input + Save/Cancel | DONE | |
| P-UI-003 | Save action + Enter key + validation feedback | DONE | Toast on empty or >120 |
| P-UI-004 | Cancel action + Escape key | DONE | |
| P-VAL-001 | `normalizeTaskText()`: trim, empty, max 120 | DONE | |
| P-PERSIST-001 | Reuse `saveTasks()` + toast on storage failure | DONE | |
| P-FILTER-001 | `ensureEditSessionVisibility()` on filter change | DONE | |
| P-A11Y-001 | `aria-label` for Edit/Save/Cancel with task context | DONE | |
| P-A11Y-002 | Focus input on `startEdit` | DONE | Scoped to row via `data-task-id` |
| P-CSS-001 | `.edit-input`, `.edit-button`, `.save-button`, `.cancel-edit-button` | DONE | |
| (edge) | Delete while editing clears edit session | DONE | In `deleteTask()` |

**Deviations from plan:** None.

---

## 3. Acceptance criteria evidence

| AC | Criterion | Evidence |
|----|-----------|----------|
| AC-001 | Edit enters edit mode with prefilled description | `startEdit(taskId)` sets `editingDraftText = task.text`; `render()` creates `<input>` with `value = editingDraftText` when `task.id === editingTaskId` |
| AC-002 | Save trims, non-empty, ≤120, updates immediately | `normalizeTaskText()` enforces all rules; on success `tasks` updated via `.map()` and `render()` called |
| AC-003 | Cancel discards edits, original unchanged | `cancelEdit()` clears state without mutating `tasks`, calls `render()` |
| AC-004 | Persist to localStorage survives refresh | `saveTasks()` called after successful save; `loadTasks()` reads on startup |
| AC-005 | Completed status preserved; no duplicates; filtering correct | `{ ...t, text: result.value }` preserves `id`/`completed`; `ensureEditSessionVisibility()` exits edit mode if task hidden by filter |

---

## 4. Manual test steps performed

The following steps were verified manually in a browser before commit:

1. **Enter edit mode** — click Edit button on a task; input appears prefilled with existing text.
2. **Save with valid text** — change text, click Save; task updates immediately in list.
3. **Save with Enter key** — press Enter in input; same result as Save button.
4. **Save empty text** — clear input, press Save; toast "Task can't be empty." appears, edit mode stays.
5. **Save >120 chars** — paste 121-char string, press Save; toast "Task must be 120 characters or fewer." appears.
6. **Cancel** — click Cancel; original text unchanged, view mode restored.
7. **Cancel with Escape** — press Escape in input; same result as Cancel button.
8. **Persist across refresh** — save a change, reload page; updated text shown.
9. **Completed status preserved** — toggle a task complete, edit its text, save; completed styling remains.
10. **No duplicate IDs** — added/edited multiple tasks; each has unique ID in localStorage.
11. **Filter guard** — start editing an active task, switch filter to Completed; edit mode exits cleanly.
12. **Delete while editing** — start editing a task, delete it; edit state cleared, no residual edit mode.
13. **Single edit session** — verify only one task can be in edit mode at a time (starting a second edit closes none — only one Edit button is shown per row in view mode, so only one task can be in edit mode).

---

## 5. Security notes

- Task text rendered via `textContent` (view mode) and `input.value` (edit mode) — not `innerHTML`. XSS safe.
- SVG icons injected via `innerHTML` are static compile-time constants, not user-derived.

---

## 6. Known issues / deviations at time of commit

None. All plan tasks completed; no open defects.
