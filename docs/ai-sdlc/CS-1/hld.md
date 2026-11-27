# High-Level Design (HLD) — CS-1 Allow users to edit existing tasks

**Document version:** 1.0  
**Story ID:** CS-1

## 1. System context
Daylight To-Do is a single-page, browser-only application. It maintains a list of tasks in memory and persists them to browser `localStorage`.

### Context diagram (logical)
```mermaid
flowchart LR
  U[End User] -->|click/type| UI[Daylight To-Do UI]
  UI <-->|read/write| LS[(localStorage
"daylight-tasks-v1")]
```

## 2. Major components
### 2.1 UI / View
- Renders task rows under current filter.
- Provides task actions:
  - Existing: Toggle complete, Delete
  - New (CS-1): Edit, Save, Cancel

### 2.2 State & domain logic
- Holds:
  - `tasks: Task[]`
  - `activeFilter`
  - **(Proposed) `editingTaskId`**
  - **(Proposed) `editingDraftText`**
- Provides operations:
  - existing: add, toggle, delete, clear completed
  - new: startEdit, updateDraft, saveEdit, cancelEdit

### 2.3 Validation
- Validates task text on add/edit.
- For edit/save: trim, non-empty, <=120 chars.

### 2.4 Persistence
- Reuses `saveTasks()` and `loadTasks()`.
- Storage failure handling remains centralized in `saveTasks()` (toast).

### 2.5 Notification
- Reuses `showToast(message)` for:
  - invalid edits
  - storage failures

## 3. Component interactions
### Interaction: entering edit mode
```mermaid
sequenceDiagram
  participant U as User
  participant UI as UI (render + handlers)
  participant S as State (tasks + edit session)

  U->>UI: Click Edit on task
  UI->>S: startEdit(taskId)
  S-->>UI: editingTaskId set; draft initialized
  UI->>UI: render() with edit row
  UI-->>U: Input focused with existing text
```

### Interaction: saving an edit
```mermaid
sequenceDiagram
  participant U as User
  participant UI as UI
  participant V as Validator
  participant S as State
  participant P as Persistence (saveTasks)

  U->>UI: Click Save (or Enter)
  UI->>V: validateEditedText(draft)
  alt invalid
    V-->>UI: validation error
    UI-->>U: toast + stay in edit mode
  else valid
    V-->>UI: normalizedText
    UI->>S: update task.text by id
    UI->>P: saveTasks()
    P-->>UI: success OR toast on failure
    UI->>S: clear edit session
    UI->>UI: render()
    UI-->>U: updated text displayed
  end
```

### Interaction: cancel
```mermaid
sequenceDiagram
  participant U as User
  participant UI as UI
  participant S as State

  U->>UI: Click Cancel (or Escape)
  UI->>S: cancelEdit()
  S-->>UI: edit session cleared
  UI->>UI: render()
  UI-->>U: original text restored
```

## 4. Data flow and state transitions
### State machine (single edit session)
```mermaid
stateDiagram-v2
  [*] --> Viewing
  Viewing --> Editing: startEdit(taskId)
  Editing --> Viewing: cancelEdit()
  Editing --> Viewing: saveEdit(valid)
  Editing --> Editing: saveEdit(invalid)
```

### Filter interaction boundary
- Filter selection changes `activeFilter` and triggers `render()`.
- **Proposed rule**: if an edit session exists but the editing task is not part of the new `visibleTasks()`, exit edit mode to avoid hidden state.

## 5. Integration boundaries
- **Browser APIs**: DOM, `localStorage`.
- No external services.

## 6. Key non-functional design notes
- Accessibility:
  - New buttons must have `aria-label`s.
  - Input should receive focus when edit mode begins.
  - Keyboard shortcuts: Enter (save) and Escape (cancel) as per plan.
- Performance:
  - Full re-render remains the strategy; edit session state prevents losing draft state.

## 7. Traceability (HLD-level)
- FR-001/FR-002: Edit button + edit-mode row rendering.
- FR-003..FR-006: save flow + validator + persistence.
- FR-007: cancel flow.
- FR-008/FR-009: update-by-id only + filter behavior preservation.
- NFR-001..NFR-004: a11y labels, focus, responsiveness, storage-failure toast.
