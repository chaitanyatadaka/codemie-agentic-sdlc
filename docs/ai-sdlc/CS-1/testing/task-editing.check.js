/*
  CS-1 Task Editing Verification Script (non-invasive)

  Goals:
  - Provide evidence-based, automated-ish validation of the task-editing feature without
    modifying application source code.
  - Because the app is browser-only (DOM + localStorage) and this environment does not
    provide a real browser runtime, this script performs:
      1) Static checks on app.js for expected edit-mode constructs.
      2) Sandboxed execution of app.js inside a minimal DOM/localStorage stub to prove
         there are no top-level runtime errors and that required globals can be wired.

  Limitations:
  - This is NOT a substitute for real browser UI testing.
  - localStorage persistence across reload is validated at code-level (presence of saveTasks/loadTasks
    and that saveEdit calls saveTasks) rather than actual reload behavior.
*/

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const repoRoot = path.resolve(__dirname, "../../../..");
const appJsPath = path.join(repoRoot, "app.js");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function readAppJs() {
  assert(fs.existsSync(appJsPath), `app.js not found at ${appJsPath}`);
  return fs.readFileSync(appJsPath, "utf8");
}

function staticChecks(appSource) {
  const expectations = [
    { id: "SC-1", desc: "Edit session state variables exist", re: /let\s+editingTaskId\s*=\s*null\s*;/ },
    { id: "SC-2", desc: "Draft text variable exists", re: /let\s+editingDraftText\s*=\s*""\s*;/ },
    { id: "SC-3", desc: "normalizeTaskText() validator exists", re: /function\s+normalizeTaskText\s*\(/ },
    { id: "SC-4", desc: "startEdit() exists", re: /function\s+startEdit\s*\(/ },
    { id: "SC-5", desc: "saveEdit() exists", re: /function\s+saveEdit\s*\(/ },
    { id: "SC-6", desc: "cancelEdit() exists", re: /function\s+cancelEdit\s*\(/ },
    { id: "SC-7", desc: "ensureEditSessionVisibility() exists", re: /function\s+ensureEditSessionVisibility\s*\(/ },
    { id: "SC-8", desc: "Edit button class present", re: /edit-button/ },
    { id: "SC-9", desc: "Edit input class present", re: /edit-input/ },
    { id: "SC-10", desc: "Save button class present", re: /save-button/ },
    { id: "SC-11", desc: "Cancel button class present", re: /cancel-edit-button/ },
    { id: "SC-12", desc: "Input maxlength 120 enforced", re: /maxLength\s*=\s*120/ },
    { id: "SC-13", desc: "saveEdit calls saveTasks", re: /function\s+saveEdit\s*\([\s\S]*?saveTasks\s*\(/ },
    { id: "SC-14", desc: "loadTasks reads STORAGE_KEY from localStorage", re: /localStorage\.getItem\(STORAGE_KEY\)/ },
    { id: "SC-15", desc: "filter change invokes ensureEditSessionVisibility", re: /ensureEditSessionVisibility\s*\(\s*\)\s*;[\s\S]*render\s*\(\s*\)\s*;/ },
  ];

  const results = expectations.map((e) => ({
    id: e.id,
    desc: e.desc,
    ok: e.re.test(appSource),
  }));

  return results;
}

function createDomStub() {
  // Minimal stub to allow app.js to execute without throwing at top-level.
  // It supports document.querySelector, createElement, and basic element APIs used by render().

  const elementsBySelector = new Map();

  function makeElement(tagName = "div") {
    return {
      tagName: tagName.toUpperCase(),
      className: "",
      type: "",
      value: "",
      textContent: "",
      innerHTML: "",
      hidden: false,
      dataset: {},
      children: [],
      attributes: new Map(),
      classList: {
        _set: new Set(),
        add(c) { this._set.add(c); },
        remove(c) { this._set.delete(c); },
        toggle(c, force) {
          if (force === undefined) {
            if (this._set.has(c)) this._set.delete(c); else this._set.add(c);
          } else {
            if (force) this._set.add(c); else this._set.delete(c);
          }
        },
      },
      setAttribute(k, v) { this.attributes.set(k, String(v)); },
      append(...nodes) { this.children.push(...nodes); },
      appendChild(node) { this.children.push(node); },
      replaceChildren(...nodes) { this.children = [...nodes]; },
      addEventListener() { /* no-op */ },
      focus() { /* no-op */ },
      querySelector() { return null; },
    };
  }

  // Pre-create elements queried by app.js
  const selectors = [
    "#task-form",
    "#task-input",
    "#task-list",
    "#empty-state",
    "#empty-title",
    "#empty-copy",
    "#all-count",
    "#remaining-count",
    "#clear-completed",
    "#toast",
    "#today-label",
  ];

  for (const sel of selectors) {
    elementsBySelector.set(sel, makeElement(sel === "#task-form" ? "form" : "div"));
  }

  // filter buttons list
  const filterBtnAll = makeElement("button");
  filterBtnAll.dataset.filter = "all";
  const filterBtnActive = makeElement("button");
  filterBtnActive.dataset.filter = "active";
  const filterBtnCompleted = makeElement("button");
  filterBtnCompleted.dataset.filter = "completed";
  elementsBySelector.set(".filter-button", [filterBtnAll, filterBtnActive, filterBtnCompleted]);

  const documentStub = {
    querySelector(selector) {
      if (selector === ".filter-button") return null; // not used
      const v = elementsBySelector.get(selector);
      if (Array.isArray(v)) return null;
      return v || null;
    },
    querySelectorAll(selector) {
      const v = elementsBySelector.get(selector);
      return Array.isArray(v) ? v : [];
    },
    createElement(tagName) {
      return makeElement(tagName);
    },
  };

  // Provide a taskList.querySelector implementation because startEdit/saveEdit use it.
  const taskList = elementsBySelector.get("#task-list");
  taskList.querySelector = () => null;

  return { documentStub };
}

function createLocalStorageStub() {
  const store = new Map();
  return {
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
    _dump() {
      return Object.fromEntries(store.entries());
    },
  };
}

function sandboxExecute(appSource) {
  const { documentStub } = createDomStub();
  const localStorageStub = createLocalStorageStub();

  const context = {
    console,
    document: documentStub,
    localStorage: localStorageStub,
    CSS: { escape: (s) => String(s) },
    Intl,
    Date,
    crypto: { randomUUID: () => "00000000-0000-0000-0000-000000000000" },
    window: {
      clearTimeout: () => {},
      setTimeout: () => 0,
    },
  };

  vm.createContext(context);
  vm.runInContext(appSource, context, { filename: "app.js" });

  // Evidence: app.js executed, and core functions exist in the sandbox.
  const exported = {
    hasNormalize: typeof context.normalizeTaskText === "function",
    hasStartEdit: typeof context.startEdit === "function",
    hasSaveEdit: typeof context.saveEdit === "function",
    hasCancelEdit: typeof context.cancelEdit === "function",
    hasEnsureVisibility: typeof context.ensureEditSessionVisibility === "function",
    localStorageKeys: Object.keys(localStorageStub._dump()),
  };

  return exported;
}

function main() {
  const appSource = readAppJs();

  const staticResults = staticChecks(appSource);
  const failed = staticResults.filter((r) => !r.ok);

  console.log("CS-1 task-editing.check.js");
  console.log("repoRoot:", repoRoot);
  console.log("appJsPath:", appJsPath);

  console.log("\n[Static checks]");
  for (const r of staticResults) {
    console.log(`${r.ok ? "PASS" : "FAIL"} ${r.id} - ${r.desc}`);
  }

  if (failed.length) {
    console.log(`\nStatic check failures: ${failed.length}`);
    process.exitCode = 2;
    return;
  }

  console.log("\n[Sandbox execution]");
  const sandbox = sandboxExecute(appSource);
  console.log(JSON.stringify(sandbox, null, 2));

  assert(sandbox.hasNormalize, "normalizeTaskText not found in sandbox");
  assert(sandbox.hasStartEdit, "startEdit not found in sandbox");
  assert(sandbox.hasSaveEdit, "saveEdit not found in sandbox");
  assert(sandbox.hasCancelEdit, "cancelEdit not found in sandbox");
  assert(sandbox.hasEnsureVisibility, "ensureEditSessionVisibility not found in sandbox");

  console.log("\nRESULT: PASS (static + sandbox execution)");
}

try {
  main();
} catch (err) {
  console.error("RESULT: FAIL", err && err.stack ? err.stack : err);
  process.exitCode = 1;
}
