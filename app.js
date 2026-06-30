'use strict';

/* ==========================================================================
   Ledger — Todo App Logic
   Vanilla JS, no dependencies. State lives in an array of task objects and
   is mirrored to localStorage on every change. The DOM is re-rendered from
   state rather than mutated ad hoc, which keeps things predictable.
   ========================================================================== */

/* ---------- Constants ---------- */

const STORAGE_KEY_TASKS = 'ledger.tasks';
const STORAGE_KEY_THEME = 'ledger.theme';
const STORAGE_KEY_FILTER = 'ledger.filter';

const FILTER_ALL = 'all';
const FILTER_ACTIVE = 'active';
const FILTER_COMPLETED = 'completed';

/* ---------- DOM references ---------- */

const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const priorityInput = document.getElementById('priority-input');
const dueDateInput = document.getElementById('due-date-input');
const taskListElement = document.getElementById('task-list');
const taskTemplate = document.getElementById('task-template');
const taskCountElement = document.getElementById('task-count');
const emptyStateElement = document.getElementById('empty-state');
const clearCompletedButton = document.getElementById('clear-completed');
const filterTabs = Array.from(document.querySelectorAll('.filter-tab'));
const themeToggleButton = document.getElementById('theme-toggle');
const storageNoteElement = document.getElementById('storage-note');

/* ---------- App state ---------- */

let tasks = [];
let currentFilter = FILTER_ALL;
let isStorageAvailable = true;
let draggedTaskId = null;

/* ==========================================================================
   Storage helpers
   ========================================================================== */

function checkStorageAvailability() {
  try {
    const testKey = '__ledger_storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch (error) {
    return false;
  }
}

function loadTasksFromStorage() {
  if (!isStorageAvailable) return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_TASKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function saveTasksToStorage() {
  if (!isStorageAvailable) return;

  try {
    window.localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
  } catch (error) {
    isStorageAvailable = false;
    showStorageWarning();
  }
}

function loadThemeFromStorage() {
  if (!isStorageAvailable) return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY_THEME);
  } catch (error) {
    return null;
  }
}

function saveThemeToStorage(theme) {
  if (!isStorageAvailable) return;
  try {
    window.localStorage.setItem(STORAGE_KEY_THEME, theme);
  } catch (error) {
    /* non-critical, ignore */
  }
}

function loadFilterFromStorage() {
  if (!isStorageAvailable) return FILTER_ALL;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY_FILTER);
    return [FILTER_ALL, FILTER_ACTIVE, FILTER_COMPLETED].includes(stored) ? stored : FILTER_ALL;
  } catch (error) {
    return FILTER_ALL;
  }
}

function saveFilterToStorage(filter) {
  if (!isStorageAvailable) return;
  try {
    window.localStorage.setItem(STORAGE_KEY_FILTER, filter);
  } catch (error) {
    /* non-critical, ignore */
  }
}

function showStorageWarning() {
  storageNoteElement.hidden = false;
}

/* ==========================================================================
   Task data helpers
   ========================================================================== */

function generateTaskId() {
  return `task_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function createTask(text, priority, dueDate) {
  return {
    id: generateTaskId(),
    text: text.trim(),
    completed: false,
    priority: priority || 'medium',
    dueDate: dueDate || '',
    createdAt: Date.now()
  };
}

function findTaskIndexById(taskId) {
  return tasks.findIndex((task) => task.id === taskId);
}

function getFilteredTasks() {
  if (currentFilter === FILTER_ACTIVE) {
    return tasks.filter((task) => !task.completed);
  }
  if (currentFilter === FILTER_COMPLETED) {
    return tasks.filter((task) => task.completed);
  }
  return tasks;
}

function getActiveTaskCount() {
  return tasks.filter((task) => !task.completed).length;
}

function isDueDateOverdue(dueDateString) {
  if (!dueDateString) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dueDate = new Date(`${dueDateString}T00:00:00`);
  return dueDate.getTime() < today.getTime();
}

function formatDueDateLabel(dueDateString) {
  if (!dueDateString) return '';

  const dueDate = new Date(`${dueDateString}T00:00:00`);
  const formatted = dueDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric'
  });

  return isDueDateOverdue(dueDateString) ? `Overdue · ${formatted}` : `Due ${formatted}`;
}

/* ==========================================================================
   Rendering
   ========================================================================== */

function renderTaskCount() {
  const activeCount = getActiveTaskCount();
  const label = activeCount === 1 ? 'task left' : 'tasks left';
  taskCountElement.textContent = `${activeCount} ${label}`;
}

function renderEmptyState(visibleTaskCount) {
  emptyStateElement.hidden = visibleTaskCount !== 0;

  if (visibleTaskCount === 0 && tasks.length > 0) {
    emptyStateElement.textContent = getEmptyStateMessageForFilter();
  } else {
    emptyStateElement.textContent = 'Nothing here yet. Add your first entry above.';
  }
}

function getEmptyStateMessageForFilter() {
  if (currentFilter === FILTER_ACTIVE) return 'No active tasks. Everything is done.';
  if (currentFilter === FILTER_COMPLETED) return 'No completed tasks yet.';
  return 'Nothing here yet. Add your first entry above.';
}

function buildTaskElement(task) {
  const fragment = taskTemplate.content.cloneNode(true);
  const taskElement = fragment.querySelector('.task');

  taskElement.dataset.taskId = task.id;
  taskElement.dataset.priority = task.priority;
  taskElement.classList.toggle('is-completed', task.completed);

  const checkbox = taskElement.querySelector('.task-checkbox');
  checkbox.checked = task.completed;

  const textElement = taskElement.querySelector('.task-text');
  textElement.textContent = task.text;

  const editInput = taskElement.querySelector('.task-edit-input');
  editInput.value = task.text;

  const dueDateElement = taskElement.querySelector('.task-due-date');
  dueDateElement.textContent = formatDueDateLabel(task.dueDate);
  dueDateElement.classList.toggle('is-overdue', isDueDateOverdue(task.dueDate) && !task.completed);

  const badgeElement = taskElement.querySelector('.priority-badge');
  badgeElement.dataset.priority = task.priority;
  badgeElement.textContent = task.priority;

  return taskElement;
}

function renderTaskList() {
  const visibleTasks = getFilteredTasks();

  taskListElement.textContent = '';

  visibleTasks.forEach((task) => {
    const taskElement = buildTaskElement(task);
    taskListElement.appendChild(taskElement);
  });

  renderEmptyState(visibleTasks.length);
  renderTaskCount();
}

function renderFilterTabs() {
  filterTabs.forEach((tab) => {
    const isActive = tab.dataset.filter === currentFilter;
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-pressed', String(isActive));
  });
}

function renderAll() {
  renderTaskList();
  renderFilterTabs();
}

/* ==========================================================================
   Task actions
   ========================================================================== */

function addTask(text, priority, dueDate) {
  const trimmedText = text.trim();
  if (!trimmedText) return;

  const newTask = createTask(trimmedText, priority, dueDate);
  tasks.push(newTask);
  saveTasksToStorage();
  renderTaskList();
  playEntryAnimationForTask(newTask.id);
}

function playEntryAnimationForTask(taskId) {
  const taskElement = taskListElement.querySelector(`[data-task-id="${taskId}"]`);
  if (!taskElement) return;

  taskElement.classList.add('is-entering');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      taskElement.classList.remove('is-entering');
    });
  });
}

function toggleTaskCompletion(taskId) {
  const taskIndex = findTaskIndexById(taskId);
  if (taskIndex === -1) return;

  tasks[taskIndex].completed = !tasks[taskIndex].completed;
  saveTasksToStorage();
  renderTaskList();
}

function deleteTask(taskId) {
  const taskElement = taskListElement.querySelector(`[data-task-id="${taskId}"]`);

  const removeFromState = () => {
    const taskIndex = findTaskIndexById(taskId);
    if (taskIndex === -1) return;
    tasks.splice(taskIndex, 1);
    saveTasksToStorage();
    renderTaskList();
  };

  if (!taskElement) {
    removeFromState();
    return;
  }

  taskElement.classList.add('is-removing');
  taskElement.addEventListener('transitionend', removeFromState, { once: true });

  // Fallback in case the transition event doesn't fire (e.g. display:none ancestor)
  window.setTimeout(removeFromState, 260);
}

function clearCompletedTasks() {
  const hasCompletedTasks = tasks.some((task) => task.completed);
  if (!hasCompletedTasks) return;

  tasks = tasks.filter((task) => !task.completed);
  saveTasksToStorage();
  renderTaskList();
}

function updateTaskText(taskId, newText) {
  const taskIndex = findTaskIndexById(taskId);
  if (taskIndex === -1) return;

  const trimmedText = newText.trim();

  if (!trimmedText) {
    deleteTask(taskId);
    return;
  }

  tasks[taskIndex].text = trimmedText;
  saveTasksToStorage();
  renderTaskList();
}

function reorderTask(draggedId, targetId) {
  if (draggedId === targetId) return;

  const draggedIndex = findTaskIndexById(draggedId);
  const targetIndex = findTaskIndexById(targetId);
  if (draggedIndex === -1 || targetIndex === -1) return;

  const [draggedTask] = tasks.splice(draggedIndex, 1);
  const newTargetIndex = findTaskIndexById(targetId);
  tasks.splice(newTargetIndex, 0, draggedTask);

  saveTasksToStorage();
  renderTaskList();
}

/* ==========================================================================
   Inline editing
   ========================================================================== */

function enterEditMode(taskElement) {
  const textElement = taskElement.querySelector('.task-text');
  const editInput = taskElement.querySelector('.task-edit-input');

  textElement.hidden = true;
  editInput.hidden = false;
  editInput.value = textElement.textContent;
  editInput.focus();
  editInput.setSelectionRange(editInput.value.length, editInput.value.length);
}

function exitEditMode(taskElement, shouldSave) {
  const textElement = taskElement.querySelector('.task-text');
  const editInput = taskElement.querySelector('.task-edit-input');
  const taskId = taskElement.dataset.taskId;

  if (shouldSave) {
    updateTaskText(taskId, editInput.value);
    return;
  }

  // Hiding the input forces a native blur, which would otherwise re-trigger
  // handleTaskListBlur and save anyway. Mark this task as "cancelling" so
  // that blur handler knows to skip the save.
  taskElement.dataset.cancellingEdit = 'true';
  textElement.hidden = false;
  editInput.hidden = true;
  textElement.focus();
  delete taskElement.dataset.cancellingEdit;
}

/* ==========================================================================
   Drag and drop reordering
   ========================================================================== */

function handleDragStart(event) {
  const taskElement = event.target.closest('.task');
  if (!taskElement) return;

  draggedTaskId = taskElement.dataset.taskId;
  taskElement.classList.add('is-dragging');
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', draggedTaskId);
}

function handleDragEnd(event) {
  const taskElement = event.target.closest('.task');
  if (taskElement) {
    taskElement.classList.remove('is-dragging');
  }
  clearAllDragOverStyles();
  draggedTaskId = null;
}

function handleDragOver(event) {
  event.preventDefault();
  const taskElement = event.target.closest('.task');
  if (!taskElement || taskElement.dataset.taskId === draggedTaskId) return;

  clearAllDragOverStyles();
  taskElement.classList.add('is-drag-over');
  event.dataTransfer.dropEffect = 'move';
}

function handleDragLeave(event) {
  const taskElement = event.target.closest('.task');
  if (taskElement) {
    taskElement.classList.remove('is-drag-over');
  }
}

function handleDrop(event) {
  event.preventDefault();
  const targetElement = event.target.closest('.task');
  clearAllDragOverStyles();

  if (!targetElement || !draggedTaskId) return;

  const targetId = targetElement.dataset.taskId;
  reorderTask(draggedTaskId, targetId);
}

function clearAllDragOverStyles() {
  taskListElement.querySelectorAll('.is-drag-over').forEach((element) => {
    element.classList.remove('is-drag-over');
  });
}

/* ==========================================================================
   Theme handling
   ========================================================================== */

function applyTheme(theme) {
  if (theme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
    themeToggleButton.setAttribute('aria-label', 'Switch to dark mode');
    themeToggleButton.setAttribute('aria-pressed', 'true');
  } else {
    document.documentElement.removeAttribute('data-theme');
    themeToggleButton.setAttribute('aria-label', 'Switch to light mode');
    themeToggleButton.setAttribute('aria-pressed', 'false');
  }
}

function toggleTheme() {
  const isCurrentlyLight = document.documentElement.getAttribute('data-theme') === 'light';
  const nextTheme = isCurrentlyLight ? 'dark' : 'light';
  applyTheme(nextTheme);
  saveThemeToStorage(nextTheme);
}

function initializeTheme() {
  const storedTheme = loadThemeFromStorage();

  if (storedTheme) {
    applyTheme(storedTheme);
    return;
  }

  const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  applyTheme(prefersLight ? 'light' : 'dark');
}

/* ==========================================================================
   Filtering
   ========================================================================== */

function setFilter(filter) {
  currentFilter = filter;
  saveFilterToStorage(filter);
  renderAll();
}

/* ==========================================================================
   Event listeners
   ========================================================================== */

function handleTaskFormSubmit(event) {
  event.preventDefault();
  addTask(taskInput.value, priorityInput.value, dueDateInput.value);
  taskInput.value = '';
  dueDateInput.value = '';
  taskInput.focus();
}

function handleTaskListClick(event) {
  const taskElement = event.target.closest('.task');
  if (!taskElement) return;

  const taskId = taskElement.dataset.taskId;

  if (event.target.closest('.delete-button')) {
    deleteTask(taskId);
    return;
  }

  if (event.target.closest('.task-checkbox')) {
    toggleTaskCompletion(taskId);
    return;
  }
}

function handleTaskListDoubleClick(event) {
  const textElement = event.target.closest('.task-text');
  if (!textElement) return;

  const taskElement = textElement.closest('.task');
  enterEditMode(taskElement);
}

function handleTaskListKeydown(event) {
  const textElement = event.target.closest('.task-text');
  if (textElement && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    const taskElement = textElement.closest('.task');
    enterEditMode(taskElement);
    return;
  }

  const editInput = event.target.closest('.task-edit-input');
  if (!editInput) return;

  const taskElement = editInput.closest('.task');

  if (event.key === 'Enter') {
    event.preventDefault();
    exitEditMode(taskElement, true);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    exitEditMode(taskElement, false);
  }
}

function handleTaskListBlur(event) {
  const editInput = event.target.closest('.task-edit-input');
  if (!editInput) return;

  const taskElement = editInput.closest('.task');
  if (taskElement.dataset.cancellingEdit === 'true') return;

  if (!taskElement.contains(document.activeElement)) {
    exitEditMode(taskElement, true);
  }
}

function attachEventListeners() {
  taskForm.addEventListener('submit', handleTaskFormSubmit);
  clearCompletedButton.addEventListener('click', clearCompletedTasks);
  themeToggleButton.addEventListener('click', toggleTheme);

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => setFilter(tab.dataset.filter));
  });

  taskListElement.addEventListener('click', handleTaskListClick);
  taskListElement.addEventListener('dblclick', handleTaskListDoubleClick);
  taskListElement.addEventListener('keydown', handleTaskListKeydown);
  taskListElement.addEventListener('focusout', handleTaskListBlur);

  taskListElement.addEventListener('dragstart', handleDragStart);
  taskListElement.addEventListener('dragend', handleDragEnd);
  taskListElement.addEventListener('dragover', handleDragOver);
  taskListElement.addEventListener('dragleave', handleDragLeave);
  taskListElement.addEventListener('drop', handleDrop);
}

/* ==========================================================================
   Initialization
   ========================================================================== */

function initializeApp() {
  isStorageAvailable = checkStorageAvailability();

  if (!isStorageAvailable) {
    showStorageWarning();
  }

  tasks = loadTasksFromStorage();
  currentFilter = loadFilterFromStorage();

  initializeTheme();
  attachEventListeners();
  renderAll();
}

document.addEventListener('DOMContentLoaded', initializeApp);
