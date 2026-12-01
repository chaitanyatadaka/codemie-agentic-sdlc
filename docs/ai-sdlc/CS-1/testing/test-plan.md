# Test Plan — CS-1 Allow users to edit existing tasks

**Document version:** 1.0  
**Story ID:** CS-1  
**Scope:** Task editing feature (edit/save/cancel/persist) + regression for existing behaviors (add/toggle/delete/filter/clear).

## 1. Objective
Validate that the CS-1 implementation allows users to edit an existing task’s text while preserving task identity and completion status, enforcing validation rules (trim, non-empty, max 120 chars), persisting to localStorage, and not regressing existing Daylight ToDo functionality.

## 2. Test strategy
Because this repository is a static browser app with no configured JS test runner and this environment does not include a real browser automation stack, testing is performed as:

1. **Static validation**
   - `node --check` syntax validation for relevant JS files.
2. **Non-invasive automated validation script**
   - `docs/ai-sdlc/CS-1/testing/task-editing.check.js` performs:
     - Static “presence” checks for key edit-mode constructs.
     - Sandboxed execution with minimal DOM/localStorage stubs to confirm no top-level runtime errors and required functions exist.
3. **Manual checks (PENDING_MANUAL)**
   - Browser UI checks for true UX behavior (focus, persistence after reload, interaction with filters) are documented and required for full confidence.

## 3. Environment
- OS: Windows (command prompt execution)
- Node.js: available at `C:\Program Files\nodejs\node.exe`
- Repository: `C:/Users/TadakaChaitanya/Desktop/Capstone-Projects/codemie-agentic-sdlc`
- Branch under test: `feature/CS-1-edit-existing-tasks`

## 4. In-scope scenarios
### Editing
- Enter edit mode for an existing task.
- Verify pre-population of existing task text.
- Save a valid edit and verify only the intended task changes.
- Cancel edit and verify no task mutation.

### Validation
- Empty input and whitespace-only input rejected.
- 120-char boundary accepted; 121+ rejected.

### Persistence
- Edited task persists after reload (manual).

### Regression
- Completion toggle continues to work.
- Deletion continues to work and does not leave edit state behind.
- Filtering continues to work; edit session exits if the task becomes invisible due to filter change.
- Clear completed continues to work.

## 5. Acceptance criteria → test mapping
| AC | Acceptance criterion | Automated coverage | Manual coverage |
|---|---|---|---|
| AC-001 | Edit existing task, pre-populated | Static+Sandbox: presence of `startEdit`, edit input rendering, `editingDraftText` initialization | UI: click Edit shows input with current text |
| AC-002 | Save with validation, immediate update | Static+Sandbox: `normalizeTaskText` rules, `saveEdit` calls `saveTasks`, input `maxLength=120` | UI: save updates row text; invalid shows toast; stays in edit |
| AC-003 | Cancel editing | Static+Sandbox: `cancelEdit` clears state and re-renders | UI: cancel discards draft, original text shown |
| AC-004 | Persist after refresh | Static: presence of `saveTasks`/`loadTasks` usage | UI: refresh retains edited text |
| AC-005 | Preserve status, no dupes, filtering works | Static: `{...t, text}` update, ensureEditSessionVisibility on filter change, delete clears edit session | UI: completed state preserved, no duplicates, filters correct |

## 6. Entry criteria
- Human code-review approval status is **APPROVED**.
- Required documents exist and are readable:
  - `requirements.md`, `implementation-plan.md`, `requirement-traceability.md`, `development-report.md`, and the approved `code-review-report.md`.
- No unreviewed implementation-source changes since the reviewed implementation commit (documentation-only deltas allowed).

## 7. Exit criteria
- `node --check` passes for relevant JS files.
- `task-editing.check.js` passes.
- Any discovered existing automated tests (if present) pass.
- Working tree is clean after test artifact generation.

## 8. Known limitations
- No browser automation executed.
- Persistence after reload, focus behavior, and full UI interaction remain **PENDING_MANUAL**.
