# Implementation Plan — CS-1 Allow users to edit existing tasks

**Document version:** 1.0  
**Story ID:** CS-1  
**Story title:** Allow users to edit existing tasks  
**Repository:** https://github.com/chaitanyatadaka/codemie-agentic-sdlc  
**Base branch:** `main`  
**Implementation branch:** `feature/CS-1-edit-existing-tasks`  
**Requirements source:** `docs/ai-sdlc/CS-1/requirements.md` (v1.0, APPROVED)

## 1. Story context & approved scope
Daylight To-Do is a static, client-side task list app that persists tasks to browser `localStorage` (`daylight-tasks-v1`). The approved CS-1 scope adds the ability to edit an existing task’s description in-place while preserving task identity (`id`) and completion state (`completed`).

### In-scope (per approved requirements)
- Add an **Edit** action for each task.
- Enter edit mode with pre-populated task text.
- Save edited text with validation (trim, non-empty, <= 120 chars).
- Cancel editing (discard changes).
- Persist changes to `localStorage`.
- Maintain filtering behavior before/during/after edits.
- Accessibility + reliability behaviors described in NFRs.

### Out-of-scope
- Editing other task properties (priority/due date/tags).
- Rich text/multi-line editing.
- Collaboration/backend sync.
- Undo/redo.

## 2. Preconditions verification (evidence-based)
### 2.1 Repository path & remote URL (verified)
- **Local path (expected):** `C:/Users/TadakaChaitanya/Desktop/Capstone-Projects/codemie-agentic-sdlc`
- **Origin remote (verified):** `https://github.com/chaitanyatadaka/codemie-agentic-sdlc.git`
  - Command: `git remote get-url origin`

### 2.2 Active branch & branch rules (verified)
- **Active branch (verified):** `feature/CS-1-edit-existing-tasks`
  - Command: `git branch --show-current`
- **Branch exists locally (verified)**
  - Command: `git branch --list "feature/CS-1-edit-existing-tasks"`
- **Not on `main`:** confirmed by active branch output.

### 2.3 Requirements document exists (verified)
- **Path:** `docs/ai-sdlc/CS-1/requirements.md`
- Existence check: file exists and was read successfully.

## 3. Repository analysis (structure & technology)
### 3.1 Observed structure (verified)
- `index.html` — static markup for the app.
- `styles.css` — styling.
- `app.js` — all application logic (task state, render loop, event handlers, localStorage, toast).
- `docs/ai-sdlc/CS-1/requirements.md` — approved requirements.

### 3.2 Current implementation characteristics (verified)
- **State:** in-memory array `tasks` loaded from `localStorage`.
- **Filtering:** `activeFilter` with helper `visibleTasks()`.
- **Render model:** `render()` rebuilds list with `taskList.replaceChildren()` and recreates DOM + listeners.
- **Persistence:** `saveTasks()` writes entire `tasks` array; catches exceptions; shows toast on failure.
- **Task model:** `{ id: string, text: string, completed: boolean }`.

### 3.3 Implications for CS-1
Because rendering recreates task rows each time, “edit mode” must be modeled in state (not only DOM). Otherwise edits could be lost on render (e.g., filtering toggle, completion toggle).

## 4. Implementation approach (high-level)
### 4.1 UX / interaction model
- Each task row gains an **Edit** button.
- When Edit is activated, that row switches to an editable control (single-line input) pre-populated with the current task text.
- In edit mode, show **Save** and **Cancel** actions.
- Validation occurs on Save: trimmed non-empty and `<= 120` chars.
- On invalid Save, keep the user in edit mode and provide feedback (primary: toast) while keeping focus in the input.

> Note: Open questions in requirements include keyboard shortcuts (Enter/Escape) and single vs multiple edit sessions. This plan proposes: **one task editable at a time** and support **Enter=Save / Escape=Cancel** as an accessibility/usability enhancement consistent with NFR-001/NFR-002. If you want a different behavior, we will adjust in Design.

### 4.2 State additions
- Add `editingTaskId: string | null` to track which task is currently being edited.
- Add `editingTextDraft: string` (or a map keyed by task id) to store draft text.
  - For “one at a time”, a single draft string is sufficient.

### 4.3 Data updates
- Saving updates only `task.text` for the matching `id`.
- Do not change `id` or `completed`.
- Call `saveTasks()` after successful edit (reuses existing localStorage reliability toast on failure).

### 4.4 Rendering changes
- In `render()`, when encountering the task whose id equals `editingTaskId`, render input + Save/Cancel controls instead of the static `<span>`.
- Ensure proper `aria-label`s for Edit/Save/Cancel controls.
- Ensure focus management:
  - On entering edit mode, focus the input.
  - On save/cancel, return focus to a sensible element (e.g., Edit button for that row) if possible; otherwise keep it deterministic (task list).

## 5. Requirement-to-task mapping (FR/NFR/AC coverage)
### Functional requirements mapping
- **FR-001 (Edit action)** → Tasks **P-UI-001**, **P-A11Y-001**
- **FR-002 (Enter edit mode, pre-populated)** → **P-STATE-001**, **P-UI-002**, **P-A11Y-002**
- **FR-003 (Save edited task)** → **P-STATE-002**, **P-UI-003**
- **FR-004 (Validation)** → **P-VAL-001**, tests **P-TEST-UNIT-001**
- **FR-005 (Immediate update)** → **P-STATE-002**, **P-UI-003**
- **FR-006 (Persist to localStorage)** → **P-PERSIST-001**, tests **P-TEST-INTEG-001**
- **FR-007 (Cancel)** → **P-STATE-003**, **P-UI-004**
- **FR-008 (Preserve id/status/no dupes)** → **P-STATE-004**, tests **P-TEST-UNIT-002**
- **FR-009 (Filtering continues)** → **P-FILTER-001**, tests **P-TEST-REG-001**

### Non-functional requirements mapping
- **NFR-001 (Accessibility)** → **P-A11Y-001**, **P-A11Y-002**, **P-TEST-A11Y-001**
- **NFR-002 (Usability)** → **P-UI-002**, **P-UI-003**, **P-UI-004**
- **NFR-003 (Performance)** → **P-PERF-001** (avoid excessive DOM work beyond current baseline)
- **NFR-004 (Reliability: storage failure toast)** → **P-PERSIST-001**, **P-TEST-NEG-001**

### Acceptance criteria mapping
- **AC-001** → **P-UI-001**, **P-UI-002**
- **AC-002** → **P-VAL-001**, **P-UI-003**
- **AC-003** → **P-UI-004**
- **AC-004** → **P-PERSIST-001**
- **AC-005** → **P-STATE-004**, **P-FILTER-001**

## 6. Work breakdown structure (WBS) & task list
> Task IDs are stable; if this plan is revised, IDs will be preserved.

### 6.1 State & domain logic
- **P-STATE-001 — Add edit session state**: introduce `editingTaskId` and draft storage; decide one-at-a-time behavior.
- **P-STATE-002 — Implement save edit flow**: update task text immutably by id; exit edit mode; call `saveTasks()`; `render()`.
- **P-STATE-003 — Implement cancel edit flow**: discard draft; exit edit mode; `render()`.
- **P-STATE-004 — Enforce invariants**: ensure edits do not change `id` or `completed` and do not create new tasks.

### 6.2 UI rendering & interactions
- **P-UI-001 — Add Edit button per row**: create button in `task-actions` next to delete; wire click handler `startEdit(task.id)`.
- **P-UI-002 — Render edit mode row**: swap text span for input + Save/Cancel; prefill with current text.
- **P-UI-003 — Save action UI**: Save button and Enter key handling; show validation feedback and keep focus on invalid.
- **P-UI-004 — Cancel action UI**: Cancel button and Escape key handling; revert.

### 6.3 Validation & messaging
- **P-VAL-001 — Centralize edit validation**: implement a function to trim, length-check (<=120), and reject empty.

### 6.4 Persistence & reliability
- **P-PERSIST-001 — Persist edited description**: reuse existing `saveTasks()`; confirm toast shown on failure; ensure UI reflects in-memory state.

### 6.5 Filtering correctness
- **P-FILTER-001 — Ensure filter behavior with edit mode**: confirm edit row appears only if task is visible under current filter; handle edge case if filter changes mid-edit (auto-cancel or keep edit session but not visible). Proposed: if edited task becomes invisible due to filter change, auto-exit edit mode to avoid hidden edit state.

### 6.6 Accessibility & focus
- **P-A11Y-001 — Add aria-labels for new controls**: Edit/Save/Cancel labels should include task text context.
- **P-A11Y-002 — Focus management**: focus input on start edit; on save/cancel, return focus to Edit button (or row) deterministically.

### 6.7 Styling (if needed)
- **P-CSS-001 — Edit mode styling**: minimal CSS for input + buttons to fit existing layout; ensure visible focus outline.

### 6.8 Test plan creation (no new frameworks assumed)
Since the repo currently has no test harness, testing will be planned as:
- Manual test checklist + optional lightweight browser-console tests for pure functions.

- **P-TEST-UNIT-001 — Validation tests (boundary/negative)**: trim, empty, 120, 121 chars.
- **P-TEST-UNIT-002 — Invariant tests**: id and completed unchanged; no duplicates.
- **P-TEST-INTEG-001 — Persistence test**: edit, refresh, confirm value from localStorage.
- **P-TEST-A11Y-001 — Keyboard operability test**: Tab to Edit; Enter save; Escape cancel; aria-label presence.
- **P-TEST-REG-001 — Regression tests**: add/toggle/delete/clear/filter still work.
- **P-TEST-NEG-001 — localStorage failure test**: simulate failure (e.g., monkey patch `localStorage.setItem` in devtools) and confirm toast.

## 7. Affected files & components
### Primary
- `app.js`
  - new edit state vars
  - new handlers: `startEdit`, `saveEdit`, `cancelEdit` (names TBD)
  - render logic updated to support edit mode
  - new validation helper

### Secondary
- `index.html`
  - likely no change (buttons are created in JS today), unless a template-based approach is introduced (not planned).
- `styles.css`
  - add styles for inline edit input and Save/Cancel buttons if needed.
- `docs/ai-sdlc/CS-1/implementation-plan.md`

## 8. Dependencies
- No new external libraries.
- Relies on existing:
  - `showToast()` for messaging.
  - `saveTasks()` for persistence.

## 9. Execution sequence (recommended)
1. **P-STATE-001**: introduce edit session state.
2. **P-UI-001**: add Edit button and handler to set edit state.
3. **P-UI-002**: render edit mode row with prefill.
4. **P-VAL-001**: implement/centralize validation.
5. **P-STATE-002** + **P-PERSIST-001**: save flow + persistence.
6. **P-STATE-003**: cancel flow.
7. **P-FILTER-001**: handle filter interactions/edge cases.
8. **P-A11Y-001** + **P-A11Y-002**: labels + focus.
9. **P-CSS-001**: polish UI.
10. Execute test tasks (**P-TEST-***), fix gaps.

## 10. Testing strategy
### Unit (logic-level; boundary/negative)
- Validate trimming behavior.
- Reject empty strings after trim.
- Accept exactly 120 chars; reject 121.
- Ensure save updates only `text`.

### Integration (DOM + state)
- Edit a task under each filter.
- Confirm UI updates immediately after save.
- Confirm cancel leaves original unchanged.

### Persistence
- After save, refresh page: task text loads from localStorage.

### Accessibility / keyboard
- Tab sequence reaches Edit/Save/Cancel.
- Enter saves when input focused.
- Escape cancels.
- `aria-label`/`aria-pressed` remain meaningful.

### Regression
- Add task still trims.
- Toggle completed still works and does not affect text.
- Delete still works and toasts.
- Clear completed still works.
- Filters still reflect correct counts/state.

### Negative / failure mode
- Simulate `localStorage.setItem` throwing; confirm toast is shown and app remains usable.

## 11. Risks & mitigations
- **R-001 Re-render disrupts editing**: mitigate by modeling edit session in state (`editingTaskId`, draft).
- **R-002 Focus/accessibility pitfalls**: mitigate with explicit focus management and keyboard handlers; ensure labels exist.
- **R-003 localStorage failures**: mitigate by keeping UI responsive and using existing toast; avoid crashing on save.
- **R-004 Filter change mid-edit hides editing row**: mitigate by auto-cancel or auto-exit edit mode when edited task is no longer visible.

## 12. Completion criteria / Definition of Done
- All FR-001..FR-009 and NFR-001..NFR-004 implemented.
- All AC-001..AC-005 demonstrated via manual test evidence.
- No regression in existing add/toggle/delete/filter/clear.
- Edit mode is keyboard-operable and labeled.
- Edit updates persist after refresh.
- Edge cases validated (empty/too long/whitespace-only).
- No commits/pushes performed during planning (this stage).
