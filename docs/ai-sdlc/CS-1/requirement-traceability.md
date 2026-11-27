# Requirement Traceability — CS-1 Allow users to edit existing tasks

**Document version:** 1.0  
**Story ID:** CS-1

> This matrix maps **every** Functional Requirement (FR), Non-Functional Requirement (NFR), and Acceptance Criterion (AC) from `requirements.md` to design components and proposed source touch points.

| Requirement ID \\ Acceptance Criterion ID | Requirement Summary | Design Component | Source or Proposed File | Implementation Task | Verification Approach |
|---|---|---|---|---|---|
| FR-001 | Provide an Edit action for each task | UI: task row actions include Edit button | `app.js` (render task row) | P-UI-001 | Manual: each row shows Edit; keyboard reachable |
| FR-002 | Enter edit mode with pre-populated current description | Edit Session State + Render: edit row input prefilled | `app.js` (startEdit + render edit row) | P-STATE-001, P-UI-002, P-A11Y-002 | Manual: click Edit → input shows existing text; focus on input |
| FR-003 | Save edited task description | Save flow updates task.text by id | `app.js` (saveEdit) | P-STATE-002, P-UI-003 | Manual: Save updates row text |
| FR-004 | Validate on save: trim, non-empty, max 120 chars | Validation helper `normalizeTaskText` | `app.js` (proposed validator) | P-VAL-001, P-TEST-UNIT-001 | Manual/console: boundary tests; invalid shows toast |
| FR-005 | Updated description appears immediately | Re-render after successful save | `app.js` (saveEdit calls render) | P-STATE-002 | Manual: immediate UI update without refresh |
| FR-006 | Persist edited description to localStorage | Reuse saveTasks after edit | `app.js` (`saveTasks()`) | P-PERSIST-001, P-TEST-INTEG-001 | Manual: refresh retains edited text |
| FR-007 | Cancel editing discards changes | Cancel clears edit session w/out mutating tasks | `app.js` (cancelEdit) | P-STATE-003, P-UI-004 | Manual: Cancel restores original text |
| FR-008 | Preserve id and completion status; no duplicates | Update-by-id only; no new task inserted | `app.js` (saveEdit task mapping) | P-STATE-004, P-TEST-UNIT-002 | Manual: completion state unchanged; no new rows created |
| FR-009 | Filtering continues to work correctly | Filter visibility enforcement + no status changes | `app.js` (ensureEditSessionVisibility; render via visibleTasks) | P-FILTER-001, P-TEST-REG-001 | Manual: edit under each filter; ensure correct visibility |
| NFR-001 | Accessibility: keyboard operable + aria labels | A11y labels + keyboard shortcuts + focus mgmt | `app.js` (aria-labels, keydown handlers) | P-A11Y-001, P-A11Y-002, P-TEST-A11Y-001 | Manual: Tab/Enter/Escape; screen reader labels inspection |
| NFR-002 | Usability: intuitive edit state; no refresh | Inline edit UI + Save/Cancel affordances | `app.js` + optional `styles.css` | P-UI-002..004, P-CSS-001 | Manual: user can recognize edit state; no refresh needed |
| NFR-003 | Performance: responsive for typical list sizes | Maintain full re-render baseline; avoid extra reflows | `app.js` (no new heavy loops beyond render) | (Proposed) P-PERF-001 | Manual: edit responsiveness with ~100 tasks |
| NFR-004 | Reliability: localStorage save fails → toast | Existing saveTasks try/catch reused | `app.js` (`saveTasks`) | P-PERSIST-001, P-TEST-NEG-001 | Manual: simulate setItem throw; toast shown; UI still updated |
| AC-001 | Edit selected → enter edit mode w/ pre-populated description | StartEdit + edit row | `app.js` | P-UI-001, P-UI-002 | Manual: click Edit shows prefilled input |
| AC-002 | Save trims, enforces non-empty and <=120, updates immediately | Validator + save flow + render | `app.js` | P-VAL-001, P-STATE-002, P-UI-003 | Manual: try whitespace; try 121 chars; verify immediate update |
| AC-003 | Cancel discards edits and keeps original | Cancel flow | `app.js` | P-STATE-003, P-UI-004 | Manual: modify draft then cancel; text unchanged |
| AC-004 | Refresh persists edited description | Persistence via saveTasks and loadTasks | `app.js` | P-PERSIST-001, P-TEST-INTEG-001 | Manual: refresh and confirm persisted text |
| AC-005 | Status unchanged, no duplicates, filtering works | Invariants + filter behavior | `app.js` | P-STATE-004, P-FILTER-001 | Manual: edit completed task; verify still completed; filter correctness |

## Missing mappings / notes
- **P-PERF-001** is referenced in the implementation plan as a performance guardrail but does not exist as an explicit task in the plan’s task list. It is marked **(Proposed)** in the table above and should be either added to the plan or removed.
