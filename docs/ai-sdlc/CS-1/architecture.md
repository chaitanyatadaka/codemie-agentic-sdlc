# Architecture — CS-1 Allow users to edit existing tasks

**Document version:** 1.0  
**Story ID:** CS-1  
**Repository:** https://github.com/chaitanyatadaka/codemie-agentic-sdlc  
**Base branch:** `main`  
**Implementation branch:** `feature/CS-1-edit-existing-tasks`

## 1. Business context
Daylight To-Do is a lightweight, single-user, browser-based task list. It prioritizes fast interaction and simple persistence using browser `localStorage`. CS-1 adds **in-place editing** of an existing task’s description without requiring delete/recreate.

### Business objectives
- Reduce user friction by enabling correction/update of task descriptions.
- Preserve task identity and completion state to avoid user confusion and maintain filtering semantics.
- Maintain existing offline-first behavior by persisting edits to `localStorage`.

## 2. System context
### Actors
- **End user** using a modern browser.

### External dependencies
- **Browser Web APIs**
  - `localStorage` for persistence (`daylight-tasks-v1`).
  - DOM APIs for rendering and events.
  - `crypto.randomUUID()` for task creation (existing).

### System boundary
- No backend services.
- No authentication/authorization.

## 3. Existing architecture (as-is)
### Overview
- **Single-page static app** composed of `index.html`, `styles.css`, `app.js`.
- **In-memory state**: `tasks: Task[]` + `activeFilter: "all" | "active" | "completed"`.
- **Persistence**: `loadTasks()` (on startup) and `saveTasks()` (after mutations) writing the entire task array to `localStorage`.
- **UI**: `render()` rebuilds the list each time using `taskList.replaceChildren()`. Each row is recreated and handlers are reattached.

### Observed modules (logical)
- **State management**: global variables and reducer-like functions (`toggleTask`, `deleteTask`, form submit handler).
- **Persistence**: `loadTasks`, `saveTasks`.
- **View rendering**: `render`, `visibleTasks`.
- **Notifications**: `showToast`.

## 4. Proposed architecture (to-be)
### Architectural change summary
Add an **Edit Session State** to model inline editing across re-renders.

#### New/extended state
- **(Proposed) `editingTaskId: string | null`** — identifies the task currently in edit mode.
- **(Proposed) `editingDraftText: string`** — current draft text for the editing task.

> Assumption (from planning): only one task is editable at a time. If later decided to support multiple simultaneous edits, `editingDraftText` becomes a map keyed by task id.

#### New/extended behaviors
- **Start edit**: set `editingTaskId` and initialize draft from the task’s existing `text`; trigger `render()`.
- **Save edit**: validate draft (trim, non-empty, <=120), update only `task.text` by id (preserving `id`, `completed`), call `saveTasks()`, clear edit state, `render()`.
- **Cancel edit**: clear edit state without changing tasks; `render()`.

#### Render strategy
- Keep current full re-render.
- Update `render()` so that if `task.id === editingTaskId`, render an input + Save/Cancel actions instead of static text.

## 5. Components & integrations
### Components
1. **UI Layer (DOM)**
   - Task list rows: view mode vs edit mode.
   - New buttons: Edit, Save, Cancel.
2. **State/Domain**
   - Task array mutations.
   - Edit session state transitions.
3. **Validation**
   - Shared validator for task text (existing add uses trim/non-empty; edit adds <=120 enforcement explicitly).
4. **Persistence**
   - Reuse `saveTasks()` to persist edited task text.
5. **Notifications**
   - Reuse `showToast()` for invalid edit feedback and persistence error handling.

### Integration points
- `localStorage.setItem/getItem`.
- No network integrations.

## 6. Data flow
### 6.1 Start edit
1. User clicks **Edit** on a task row.
2. Handler sets `(proposed) editingTaskId` and `(proposed) editingDraftText`.
3. `render()` is called.
4. UI renders input pre-populated with draft; focus moves to input (a11y requirement).

### 6.2 Save edit
1. User clicks **Save** (or presses Enter).
2. Validate: `trim`, non-empty, `<=120`.
3. If invalid → toast + keep edit mode + maintain focus.
4. If valid → update `tasks` in memory by id (text only) → call `saveTasks()` → clear edit session → `render()`.

### 6.3 Cancel edit
1. User clicks **Cancel** (or presses Escape).
2. Clear edit session state.
3. `render()` returns row to view mode without changing task data.

### 6.4 Filter interaction
- Filter changes cause `render()`.
- Proposed behavior: if filter change hides the editing task (i.e., it is not in `visibleTasks()`), automatically exit edit mode to avoid hidden edit session.

## 7. Security, privacy, compatibility
### Security/privacy
- No sensitive data; tasks are stored locally in `localStorage`.
- Ensure edited text is rendered via `textContent` (existing) to avoid HTML injection.

### Compatibility
- Works on modern browsers supporting:
  - `localStorage`
  - `addEventListener`
  - `crypto.randomUUID()` (already required for add)

## 8. Decisions, assumptions, and risks
### Key decisions
- **D-001**: Model edit mode in state (not only DOM) to survive full re-render.
- **D-002**: Reuse existing full re-render strategy; keep architecture simple.
- **D-003**: Use `showToast()` for validation and storage failure feedback (consistent with current UX).

### Assumptions
- **A-001**: One task editable at a time.
- **A-002**: Completed tasks are editable (matches requirements phrasing; confirm during review if desired).
- **A-003**: Single-line input is sufficient (max 120 chars).

### Risks & mitigations
- **R-001** Re-render disrupts inline editing → mitigate with edit session state.
- **R-002** Focus/keyboard issues → explicit focus management and key handlers (Enter/Escape).
- **R-003** `localStorage` failures → reuse existing try/catch + toast in `saveTasks()`.
- **R-004** Filter changes mid-edit → auto-exit edit mode or keep state but invisible; proposed auto-exit.
