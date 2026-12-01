# Low-Level Design (LLD) — CS-1 Allow users to edit existing tasks

**Document version:** 1.0  
**Story ID:** CS-1

## 1. Overview
This LLD specifies the concrete module responsibilities and proposed function-level changes in `app.js` to support editing task descriptions, while preserving existing behavior (add/toggle/delete/filter/clear completed).

> Note: Identifiers and function names below are **proposed**. The current repository does not yet contain these edit functions.

## 2. Module & function responsibilities (existing vs proposed)
### 2.1 Existing functions (verified in `app.js`)
- `loadTasks(): Task[]` — parse and validate tasks from `localStorage`.
- `saveTasks(): void` — persist `tasks` array to `localStorage`, show toast on failure.
- `showToast(message: string): void` — transient UI notification.
- `visibleTasks(): Task[]` — returns tasks based on `activeFilter`.
- `render(): void` — full re-render of task list and counts.
- `toggleTask(id: string): void` — toggle completion status.
- `deleteTask(id: string): void` — remove task; toast.

### 2.2 Proposed additions for CS-1
#### State
- **(Proposed)** `let editingTaskId: string | null = null;`
- **(Proposed)** `let editingDraftText = "";`
- **(Optional proposed)** `let pendingFocusTaskId: string | null = null;`
  - Used to return focus deterministically after save/cancel.

#### Validation
- **(Proposed)** `function normalizeTaskText(raw: string): { ok: true; value: string } | { ok: false; reason: "EMPTY" | "TOO_LONG" }`
  - `value = raw.trim()`
  - `EMPTY` if `value.length === 0`
  - `TOO_LONG` if `value.length > 120`

#### Edit session functions
- **(Proposed)** `function startEdit(taskId: string): void`
  - Find task by id.
  - Set `editingTaskId = taskId`.
  - Set `editingDraftText = task.text`.
  - Set `pendingFocusTaskId = taskId` (optional).
  - `render()`.

- **(Proposed)** `function updateEditDraft(next: string): void`
  - Set `editingDraftText = next`.
  - No persistence.
  - (Implementation option) no render; keep DOM as source-of-truth while typing. If the app chooses controlled rendering, re-render carefully to avoid cursor jumps.

- **(Proposed)** `function saveEdit(): void`
  - Precondition: `editingTaskId !== null`.
  - Run `normalizeTaskText(editingDraftText)`.
  - If invalid: `showToast(...)`; keep edit mode; focus input.
  - If valid:
    - Update `tasks = tasks.map(t => t.id===editingTaskId ? { ...t, text: normalized } : t)`
    - Call `saveTasks()`.
    - Clear `editingTaskId` and `editingDraftText`.
    - `render()`.

- **(Proposed)** `function cancelEdit(): void`
  - Clear `editingTaskId` and `editingDraftText`.
  - `render()`.

#### Filter/edit interaction
- **(Proposed)** `function ensureEditSessionVisibility(): void`
  - If `editingTaskId` is set and `visibleTasks()` does not include it, clear edit session.
  - Called on filter change handler before `render()`.

## 3. Data model changes
### 3.1 Task model
No schema changes.
- Existing: `Task = { id: string, text: string, completed: boolean }`

### 3.2 localStorage format
No change.
- Key: `daylight-tasks-v1`
- Value: JSON array of tasks.

## 4. UI rendering changes (detailed)
### 4.1 Row rendering
In `render()`, for each `task` in `filteredTasks`:

#### View mode (existing)
- Check button (toggle)
- Text span
- Delete button

#### Edit mode (proposed)
If `task.id === editingTaskId`:
- Check button remains available (decision: keep enabled; alternative is disable during editing). If left enabled, it must not clear the edit session unexpectedly.
- Replace the text `<span>` with an `<input type="text">`:
  - `value = editingDraftText`
  - `maxLength = 120` (mirrors HTML input constraint used in add form)
  - `aria-label = "Edit task description"` (or include old text context)
- Replace delete action set with:
  - Save button
  - Cancel button
  - (Optionally keep Delete; not required by requirements)

### 4.2 Event handlers for edit controls
- Edit button (`type="button"`) on each row:
  - click → `startEdit(task.id)`
- Edit input:
  - `input` event → `updateEditDraft(e.target.value)` (or keep draft in DOM and only read on save)
  - `keydown`:
    - Enter → prevent default and call `saveEdit()`
    - Escape → prevent default and call `cancelEdit()`
- Save button:
  - click → `saveEdit()`
- Cancel button:
  - click → `cancelEdit()`

## 5. Validation rules
Applies on Save:
- Trim leading/trailing whitespace.
- Reject empty-after-trim.
- Reject length > 120.

### Feedback behavior (proposed)
- On invalid save:
  - Use toast (existing mechanism) with messages like:
    - "Task can’t be empty." for empty
    - "Task must be 120 characters or fewer." for too long
  - Keep edit mode active.
  - Keep focus in the edit input.

## 6. Error handling
### Persistence errors
- Use existing `saveTasks()` behavior:
  - Catch `localStorage.setItem` errors.
  - Show toast: "Couldn't save your changes in this browser."
- In-memory tasks remain updated (per NFR-004). This is current behavior because the mutation happens before `saveTasks()` is called.

### Invalid edit attempts
- Do not modify tasks.
- Do not exit edit mode.
- Provide toast + focus.

## 7. Persistence behavior
- Only persist on successful save.
- Cancel does not persist.
- Edit draft is not persisted.

## 8. Edge cases
- **E-001** Editing task while filters change: ensure edit session is cleared if the task is no longer visible.
- **E-002** Editing a task then deleting it (if delete remains accessible elsewhere): ensure edit state clears when the underlying task is removed.
- **E-003** Rapid re-renders: avoid losing draft by keeping draft in state.
- **E-004** Task text used in aria-labels: keep them concise; consider truncation to avoid huge labels.
- **E-005** Whitespace-only edits: rejected after trim.

## 9. Testability notes (design-time)
- `normalizeTaskText` is pure and can be tested easily (manual/console tests if no harness).
- Save/cancel flows can be validated via a deterministic checklist:
  - edit/save updates only `text` and persists across refresh.
  - edit/cancel leaves storage unchanged.
  - Enter/Escape work.
  - Focus moves to the edit input when entering edit mode.

## 10. Proposed file touch points
- `app.js`
  - Add edit state variables.
  - Extend `render()` to render edit mode row.
  - Add handlers: startEdit/saveEdit/cancelEdit and optional draft update/visibility enforcement.
- `styles.css` (optional)
  - Styling for edit input and Save/Cancel buttons.
