# Requirements — CS-1 Allow users to edit existing tasks

**Document version:** 1.0  
**Story ID:** CS-1  
**Story title:** Allow users to edit existing tasks  
**Source:** Jira (https://chaitanyatadaka27.atlassian.net/browse/CS-1)

## 1. Story information & business objective
**User story (from Jira):**
> As a user of the Daylight To-Do application, I want to edit the description of an existing task so that I can correct mistakes or update task details without deleting and recreating the task.

**Business objective:**
Enable users to correct or update an existing task’s description in-place while preserving the task’s identity and completion status, and persisting the update to browser local storage.

## 2. Repository / product context (verified)
**Repository:** https://github.com/chaitanyatadaka/codemie-agentic-sdlc  
**App type:** Static front-end web app (HTML/CSS/Vanilla JS)  
**Persistence:** Browser `localStorage` (key: `daylight-tasks-v1`)  

### 2.1 Key existing artifacts (verified)
- `index.html`: task input form (maxlength=120), filter buttons (all/active/completed), task list container.
- `app.js`:
  - Task model in memory: `{ id: string, text: string, completed: boolean }`
  - Capabilities: add task, toggle complete, delete task, filter tasks, clear completed
  - Persistence: `loadTasks()` + `saveTasks()` to `localStorage`
  - UI rendering: `render()` rebuilds list using `replaceChildren()`

## 3. Existing functionality (verified)
1. **Add task** via form submit; text trimmed; empty prevented; stored with `crypto.randomUUID()`.
2. **Complete/uncomplete task** via check button; does not change task text.
3. **Delete task** via delete button; shows toast “Task removed”.
4. **Filter tasks** using buttons: All / To do / Completed.
5. **Clear completed** removes completed tasks; toast “Completed tasks cleared”.
6. **Persistence** for all above actions through `localStorage`.

## 4. User roles
- **End User (primary):** Uses the app in a browser to manage tasks.

## 5. Scope
### In-scope
- Editing an existing task’s **description/text**.
- Save/cancel edit interaction.
- Validations: trim spaces; non-empty; max length 120.
- Persisting edited text to `localStorage`.
- Preserve completion status and existing filters.

### Out of scope
- Editing other properties (due date, priority, tags).
- Multi-line descriptions / rich text.
- Collaboration, sync, or backend persistence.
- Undo/redo history.

## 6. Functional requirements

### FR-001 — Provide an Edit action for each task
The UI shall present an **Edit** action for every task row regardless of completion status.

### FR-002 — Enter edit mode for a task
When the user activates Edit for a task:
- The application shall switch that task row into an editable state.
- The current task description shall be pre-populated in an editable control.

### FR-003 — Support saving an edited task
The application shall allow the user to save changes to the task description from edit mode.

### FR-004 — Validate updated description on save
On save attempt, the application shall:
- Trim leading and trailing whitespace.
- Reject empty resulting text.
- Enforce a maximum length of **120 characters**.

### FR-005 — Apply changes immediately in the list
After a successful save, the updated description shall immediately appear in the task list.

### FR-006 — Persist edited description
After a successful save, the application shall persist the updated task text to browser `localStorage` so that it remains after refresh.

### FR-007 — Cancel editing without changes
The application shall allow the user to cancel edit mode.
On cancel:
- Any unsaved changes shall be discarded.
- The original task description shall remain unchanged.

### FR-008 — Preserve task identity and status
Editing a task shall not:
- Change the task’s `id`.
- Change the task’s `completed` state.
- Create a duplicate task.

### FR-009 — Maintain filter behavior while editing
Editing shall not break existing filtering behavior:
- Tasks shall continue to appear under the correct filter (all/active/completed) based on completion status.
- After saving, the task remains visible or hidden according to the currently active filter.

## 7. Non-functional requirements

### NFR-001 — Accessibility
Edit interactions shall be operable via keyboard and expose appropriate accessible labels (e.g., aria-labels) consistent with existing UI patterns.

### NFR-002 — Usability
Editing shall be intuitive and require no page refresh. The user should be able to recognize the editable state and how to save/cancel.

### NFR-003 — Performance
Rendering and edit operations shall remain responsive for typical task list sizes (e.g., up to hundreds of tasks) given current full re-render approach.

### NFR-004 — Reliability (storage)
If `localStorage` write fails, the application shall keep the in-memory update (if already applied) and notify the user using the existing toast mechanism.

## 8. Acceptance criteria (testable)

### AC-001 — Edit an existing task
**Given** a task exists in the list  
**When** the user selects Edit on that task  
**Then** the task enters edit mode with its current description pre-populated.

### AC-002 — Save changes with validation
**Given** a task is in edit mode  
**When** the user saves an updated description  
**Then** leading/trailing spaces are removed  
**And** the resulting description is not empty  
**And** the description length is at most 120 characters  
**And** the updated description appears immediately in the list.

### AC-003 — Cancel editing
**Given** a task is in edit mode and the user has unsaved edits  
**When** the user cancels  
**Then** the app discards the unsaved edits  
**And** the original description remains unchanged.

### AC-004 — Persist updated tasks
**Given** a task description was saved after editing  
**When** the user refreshes the browser  
**Then** the edited description remains present (loaded from `localStorage`).

### AC-005 — Preserve existing task status and behavior
**Given** a task is completed (or active)  
**When** the user edits and saves its description  
**Then** the completion status remains unchanged  
**And** the task is not duplicated  
**And** filtering continues to work correctly.

## 9. Business rules & validations
- BR-001: Task description is stored as a single string (`task.text`).
- BR-002: Trim whitespace on save (equivalent to `String.prototype.trim()`).
- BR-003: Empty descriptions are invalid after trimming.
- BR-004: Maximum allowed length is 120 characters.
- BR-005: Edits affect only `text`; `id` and `completed` must remain unchanged.

## 10. Assumptions & constraints
- The app is client-only and uses `localStorage` with key `daylight-tasks-v1`.
- The current rendering strategy re-creates the list on each `render()`.
- Only one browser user context is considered.
- Task text is plain text (no HTML rendering).

## 11. Dependencies
- Browser support for:
  - `localStorage`
  - `crypto.randomUUID()`
- Existing toast UI (`#toast`) for non-blocking notifications.

## 12. Risks
- R-001: Full re-rendering (`replaceChildren`) may interfere with an inline editing control if not modeled carefully (edit state must be tracked).
- R-002: Accessibility gaps if edit controls do not have proper focus management.
- R-003: Storage quota or privacy mode may cause `localStorage` writes to fail.

## 13. Open questions
1. Should the app allow **editing multiple tasks at once**, or only one task in edit mode at a time?
2. What should happen if the user tries to save an invalid edit (empty/too long): inline message, toast, or input styling?
3. Should saving be possible via **Enter**, and cancel via **Escape** (keyboard shortcuts)?
4. Should completed tasks be editable, or read-only? (Story implies yes, but confirm.)

## 14. Requirement traceability
| Jira item / AC | Related requirements |
|---|---|
| AC1 Edit an existing task | FR-001, FR-002 |
| AC2 Save changes | FR-003, FR-004, FR-005 |
| AC3 Cancel editing | FR-007 |
| AC4 Persist updated tasks | FR-006 |
| AC5 Preserve status / no duplicates / filtering | FR-008, FR-009 |
