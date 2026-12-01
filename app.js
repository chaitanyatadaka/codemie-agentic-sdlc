const STORAGE_KEY = "daylight-tasks-v1";
const CHECK_ICON = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8.2 3 3 6-6.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>';
const DELETE_ICON = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 6h11M8 6V4.5h4V6m2.5 0-.6 9.5H6.1L5.5 6m2.7 2.5v4.5m3.6-4.5v4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /></svg>';
const EDIT_ICON = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M13.5 3.5a2.121 2.121 0 0 1 3 3L7 16H4v-3L13.5 3.5z" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /></svg>';

const form = document.querySelector("#task-form");
const input = document.querySelector("#task-input");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const emptyTitle = document.querySelector("#empty-title");
const emptyCopy = document.querySelector("#empty-copy");
const allCount = document.querySelector("#all-count");
const remainingCount = document.querySelector("#remaining-count");
const clearCompletedButton = document.querySelector("#clear-completed");
const filterButtons = [...document.querySelectorAll(".filter-button")];
const toast = document.querySelector("#toast");

let tasks = loadTasks();
let activeFilter = "all";
let toastTimer;

// P-STATE-001: Edit session state — one task editable at a time
let editingTaskId = null;
let editingDraftText = "";

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return [];

    return saved.filter((task) =>
      task &&
      typeof task.id === "string" &&
      typeof task.text === "string" &&
      typeof task.completed === "boolean"
    );
  } catch (error) {
    console.error("Could not load saved tasks.", error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Could not save tasks.", error);
    showToast("Couldn't save your changes in this browser.");
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function visibleTasks() {
  if (activeFilter === "active") return tasks.filter((task) => !task.completed);
  if (activeFilter === "completed") return tasks.filter((task) => task.completed);
  return tasks;
}

function labelText(text) {
  return text.length > 40 ? text.slice(0, 40) + "…" : text;
}

// P-VAL-001: Centralized edit validation — trim, non-empty, max 120 chars
function normalizeTaskText(raw) {
  const value = raw.trim();
  if (value.length === 0) return { ok: false, reason: "EMPTY" };
  if (value.length > 120) return { ok: false, reason: "TOO_LONG" };
  return { ok: true, value };
}

// P-STATE-001: Start edit — sets edit session state and re-renders
function startEdit(taskId) {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;
  editingTaskId = taskId;
  editingDraftText = task.text;
  render();
  // P-A11Y-002: Focus the edit input scoped to this task's row
  const row = taskList.querySelector(`[data-task-id="${CSS.escape(taskId)}"]`);
  const editInput = row ? row.querySelector(".edit-input") : null;
  if (editInput) editInput.focus();
}

// P-STATE-002 + P-PERSIST-001: Save edit — validate, update, persist
function saveEdit() {
  if (!editingTaskId) return;

  const result = normalizeTaskText(editingDraftText);

  if (!result.ok) {
    if (result.reason === "EMPTY") {
      showToast("Task can't be empty.");
    } else {
      showToast("Task must be 120 characters or fewer.");
    }
    // Keep edit mode active and return focus to input
    const activeRow = taskList.querySelector(`[data-task-id="${CSS.escape(editingTaskId)}"]`);
    const editInput = activeRow ? activeRow.querySelector(".edit-input") : null;
    if (editInput) editInput.focus();
    return;
  }

  // P-STATE-004: Update only text; preserve id and completed (no duplicates)
  tasks = tasks.map((t) =>
    t.id === editingTaskId ? { ...t, text: result.value } : t
  );
  saveTasks();
  editingTaskId = null;
  editingDraftText = "";
  render();
}

// P-STATE-003: Cancel edit — discard draft, exit edit mode
function cancelEdit() {
  editingTaskId = null;
  editingDraftText = "";
  render();
}

// P-FILTER-001: If the editing task is no longer visible after filter change, exit edit mode
function ensureEditSessionVisibility() {
  if (editingTaskId !== null) {
    const visible = visibleTasks();
    const stillVisible = visible.some((t) => t.id === editingTaskId);
    if (!stillVisible) {
      editingTaskId = null;
      editingDraftText = "";
    }
  }
}

function render() {
  const remaining = tasks.filter((task) => !task.completed).length;
  const completed = tasks.length - remaining;
  const filteredTasks = visibleTasks();

  taskList.replaceChildren();
  filteredTasks.forEach((task) => {
    const row = document.createElement("li");
    row.className = "task-row" + (task.completed ? " is-completed" : "");
    row.dataset.taskId = task.id;

    const main = document.createElement("div");
    main.className = "task-main";

    const checkButton = document.createElement("button");
    checkButton.className = "check-button";
    checkButton.type = "button";
    checkButton.setAttribute("aria-label", task.completed ? "Mark " + labelText(task.text) + " as to do" : "Complete " + labelText(task.text));
    checkButton.setAttribute("aria-pressed", String(task.completed));
    checkButton.innerHTML = CHECK_ICON;
    checkButton.addEventListener("click", () => toggleTask(task.id));

    const actions = document.createElement("div");
    actions.className = "task-actions";

    // P-UI-002: Render edit mode row when this task is being edited
    if (task.id === editingTaskId) {
      // Replace text span with an edit input
      const editInput = document.createElement("input");
      editInput.type = "text";
      editInput.className = "edit-input";
      editInput.value = editingDraftText;
      editInput.maxLength = 120;
      editInput.setAttribute("aria-label", "Edit task: " + labelText(task.text));

      // P-UI-003: Handle input changes (keep draft in sync)
      editInput.addEventListener("input", (e) => {
        editingDraftText = e.target.value;
      });

      // P-UI-003: Enter key saves; P-UI-004: Escape key cancels
      editInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          saveEdit();
        } else if (e.key === "Escape") {
          e.preventDefault();
          cancelEdit();
        }
      });

      // P-UI-003: Save button
      const saveButton = document.createElement("button");
      saveButton.className = "save-button";
      saveButton.type = "button";
      saveButton.textContent = "Save";
      saveButton.setAttribute("aria-label", "Save changes to task: " + labelText(task.text));
      saveButton.addEventListener("click", () => saveEdit());

      // P-UI-004: Cancel button
      const cancelButton = document.createElement("button");
      cancelButton.className = "cancel-edit-button";
      cancelButton.type = "button";
      cancelButton.textContent = "Cancel";
      cancelButton.setAttribute("aria-label", "Cancel editing task: " + labelText(task.text));
      cancelButton.addEventListener("click", () => cancelEdit());

      main.append(checkButton, editInput);
      actions.append(saveButton, cancelButton);
    } else {
      // View mode (existing behavior)
      const text = document.createElement("span");
      text.className = "task-text";
      text.textContent = task.text;

      // P-UI-001: Edit button per row
      const editButton = document.createElement("button");
      editButton.className = "edit-button";
      editButton.type = "button";
      // P-A11Y-001: aria-label includes task context
      editButton.setAttribute("aria-label", "Edit " + labelText(task.text));
      editButton.innerHTML = EDIT_ICON;
      editButton.addEventListener("click", () => startEdit(task.id));

      const deleteButton = document.createElement("button");
      deleteButton.className = "delete-button";
      deleteButton.type = "button";
      deleteButton.setAttribute("aria-label", "Delete " + labelText(task.text));
      deleteButton.innerHTML = DELETE_ICON;
      deleteButton.addEventListener("click", () => deleteTask(task.id));

      main.append(checkButton, text);
      actions.append(editButton, deleteButton);
    }

    row.append(main, actions);
    taskList.append(row);
  });

  allCount.textContent = String(tasks.length);
  remainingCount.textContent = remaining === 0
    ? tasks.length === 0 ? "Nothing on the list just yet" : "All caught up — lovely work!"
    : `${remaining} ${remaining === 1 ? "task" : "tasks"} left`;
  clearCompletedButton.hidden = completed === 0;

  const isEmpty = filteredTasks.length === 0;
  emptyState.classList.toggle("is-visible", isEmpty);
  if (isEmpty && activeFilter === "completed" && tasks.length > 0) {
    emptyTitle.textContent = "Nothing completed yet.";
    emptyCopy.textContent = "Your finished tasks will show up here.";
  } else if (isEmpty && activeFilter === "active" && tasks.length > 0) {
    emptyTitle.textContent = "All done for now.";
    emptyCopy.textContent = "Enjoy the feeling of a clear list.";
  } else {
    emptyTitle.textContent = "A fresh start.";
    emptyCopy.textContent = "Add your first task and make today yours.";
  }
}

function toggleTask(id) {
  tasks = tasks.map((task) => task.id === id ? { ...task, completed: !task.completed } : task);
  saveTasks();
  render();
}

function deleteTask(id) {
  // If the deleted task is being edited, clear edit session
  if (editingTaskId === id) {
    editingTaskId = null;
    editingDraftText = "";
  }
  tasks = tasks.filter((task) => task.id !== id);
  saveTasks();
  render();
  showToast("Task removed");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }

  tasks.unshift({ id: crypto.randomUUID(), text, completed: false });
  saveTasks();
  activeFilter = "all";
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === activeFilter;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  render();
  form.reset();
  input.focus();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle("is-active", isActive);
      filterButton.setAttribute("aria-pressed", String(isActive));
    });
    // P-FILTER-001: Ensure editing task is still visible after filter change
    ensureEditSessionVisibility();
    render();
  });
});

clearCompletedButton.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  render();
  showToast("Completed tasks cleared");
});


const today = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
}).format(new Date());
document.querySelector("#today-label").textContent = today;

render();
