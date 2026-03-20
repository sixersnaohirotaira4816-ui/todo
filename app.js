'use strict';

// ── Storage ───────────────────────────────────────────────
const STORAGE_KEY = 'todo_tasks';

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// ── State ─────────────────────────────────────────────────
let tasks  = loadTasks();
let filter = 'all';   // 'all' | 'active' | 'completed'

// ── Helpers ───────────────────────────────────────────────
function genId() {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function today() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${y}/${m}/${d}`;
}

function isOverdue(dateStr) {
  return dateStr && dateStr < today();
}

function filteredTasks() {
  if (filter === 'active')    return tasks.filter(t => !t.completed);
  if (filter === 'completed') return tasks.filter(t =>  t.completed);
  return tasks;
}

// ── CRUD ──────────────────────────────────────────────────
function addTask(text, dueDate, priority) {
  tasks.push({
    id:        genId(),
    text:      text.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
    dueDate:   dueDate || null,
    priority:  priority || null,
  });
  saveTasks(tasks);
  render();
}

function toggleTask(id) {
  const t = tasks.find(t => t.id === id);
  if (t) { t.completed = !t.completed; saveTasks(tasks); render(); }
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks(tasks);
  render();
}

function updateText(id, newText) {
  const trimmed = newText.trim();
  if (!trimmed) return;
  const t = tasks.find(t => t.id === id);
  if (t) { t.text = trimmed; saveTasks(tasks); render(); }
}

function clearCompleted() {
  tasks = tasks.filter(t => !t.completed);
  saveTasks(tasks);
  render();
}

// ── Render ────────────────────────────────────────────────
function render() {
  const list   = document.getElementById('taskList');
  const shown  = filteredTasks();
  const active = tasks.filter(t => !t.completed).length;

  // Badge
  const badge = document.getElementById('activeCount');
  badge.textContent = active > 0 ? active : '';

  // Footer info
  const footer = document.getElementById('footerInfo');
  footer.textContent = `${active} 件残り`;

  // Task list
  if (shown.length === 0) {
    list.innerHTML = '<li class="empty-state">タスクはありません</li>';
    return;
  }

  list.innerHTML = '';
  shown.forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.completed ? ' completed' : '');
    li.dataset.id = task.id;

    // Checkbox
    const check = document.createElement('input');
    check.type      = 'checkbox';
    check.className = 'task-check';
    check.checked   = task.completed;
    check.addEventListener('change', () => toggleTask(task.id));

    // Priority dot
    const dot = document.createElement('span');
    dot.className = 'priority-dot ' + (task.priority || 'none');

    // Body
    const body = document.createElement('div');
    body.className = 'task-body';

    // Text
    const textEl = document.createElement('span');
    textEl.className = 'task-text';
    textEl.textContent = task.text;
    textEl.title = 'ダブルクリックで編集';
    textEl.addEventListener('dblclick', () => startEdit(task.id, textEl));

    body.appendChild(textEl);

    // Due date
    if (task.dueDate) {
      const meta  = document.createElement('div');
      meta.className = 'task-meta';
      const due   = document.createElement('span');
      due.className = 'due' + (isOverdue(task.dueDate) && !task.completed ? ' overdue' : '');
      due.textContent = (isOverdue(task.dueDate) && !task.completed ? '⚠ ' : '📅 ') + formatDate(task.dueDate);
      meta.appendChild(due);
      body.appendChild(meta);
    }

    // Delete button
    const delBtn = document.createElement('button');
    delBtn.className = 'btn-delete';
    delBtn.textContent = '✕';
    delBtn.title = '削除';
    delBtn.addEventListener('click', () => deleteTask(task.id));

    li.appendChild(check);
    li.appendChild(dot);
    li.appendChild(body);
    li.appendChild(delBtn);
    list.appendChild(li);
  });
}

// ── Inline Edit ───────────────────────────────────────────
function startEdit(id, textEl) {
  const input = document.createElement('input');
  input.type      = 'text';
  input.className = 'edit-input';
  input.value     = textEl.textContent;
  input.maxLength = 200;

  textEl.replaceWith(input);
  input.focus();
  input.select();

  function commit() {
    const val = input.value.trim();
    if (val && val !== textEl.textContent) updateText(id, val);
    else render();
  }

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter')  { e.preventDefault(); commit(); }
    if (e.key === 'Escape') { render(); }
  });
  input.addEventListener('blur', commit);
}

// ── UI Event Listeners ────────────────────────────────────
document.getElementById('addBtn').addEventListener('click', () => {
  const text     = document.getElementById('taskInput').value;
  const dueDate  = document.getElementById('dueDateInput').value;
  const priority = document.getElementById('priorityInput').value;
  if (!text.trim()) {
    document.getElementById('taskInput').focus();
    return;
  }
  addTask(text, dueDate, priority);
  document.getElementById('taskInput').value    = '';
  document.getElementById('dueDateInput').value  = '';
  document.getElementById('priorityInput').value = '';
  document.getElementById('taskInput').focus();
});

document.getElementById('taskInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('addBtn').click();
});

document.getElementById('clearBtn').addEventListener('click', clearCompleted);

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    filter = tab.dataset.filter;
    render();
  });
});

// ── Init ──────────────────────────────────────────────────
render();
