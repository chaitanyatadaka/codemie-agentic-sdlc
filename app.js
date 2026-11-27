const STORAGE_KEY = "daylight-tasks-v1";
const CHECK_ICON = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8.2 3 3 6-6.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>';
const DELETE_ICON = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 6h11M8 6V4.5h4V6m2.5 0-.6 9.5H6.1L5.5 6m2.7 2.5v4.5m3.6-4.5v4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /></svg>';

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

function render() {
  const remaining = tasks.filter((task) => !task.completed).length;
  const completed = tasks.length - remaining;
  const filteredTasks = visibleTasks();

  taskList.replaceChildren();
  filteredTasks.forEach((task) => {
    const row = document.createElement("li");
    row.className = `task-row${task.completed ? " is-completed" : ""}`;

    const main = document.createElement("div");
    main.className = "task-main";

    const checkButton = document.createElement("button");
    checkButton.className = "check-button";
    checkButton.type = "button";
    checkButton.setAttribute("aria-label", task.completed ? `Mark ${task.text} as to do` : `Complete ${task.text}`);
    checkButton.setAttribute("aria-pressed", String(task.completed));
    checkButton.innerHTML = CHECK_ICON;
    checkButton.addEventListener("click", () => toggleTask(task.id));

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const actions = document.createElement("div");
    actions.className = "task-actions";
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.setAttribute("aria-label", `Delete ${task.text}`);
    deleteButton.innerHTML = DELETE_ICON;
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    main.append(checkButton, text);
    actions.append(deleteButton);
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
