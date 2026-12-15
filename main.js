import './style.css'

const STORAGE_KEY = 'taskflow.tasks'
const THEME_KEY = 'taskflow.theme'

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }

const state = {
  tasks: [],
  filter: 'all',
  search: '',
  sort: 'created',
  editingId: null,
}

const els = {
  form: document.getElementById('task-form'),
  formTitle: document.getElementById('form-title'),
  submitBtn: document.getElementById('form-submit'),
  cancelEdit: document.getElementById('cancel-edit'),
  taskId: document.getElementById('task-id'),
  title: document.getElementById('task-title'),
  priority: document.getElementById('task-priority'),
  deadline: document.getElementById('task-deadline'),
  notes: document.getElementById('task-notes'),
  search: document.getElementById('search'),
  sort: document.getElementById('sort'),
  list: document.getElementById('task-list'),
  empty: document.getElementById('empty-state'),
  themeToggle: document.getElementById('theme-toggle'),
  statTotal: document.getElementById('stat-total'),
  statPending: document.getElementById('stat-pending'),
  statCompleted: document.getElementById('stat-completed'),
  statOverdue: document.getElementById('stat-overdue'),
}

/* ---------- Storage ---------- */

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      state.tasks = sampleTasks()
      saveTasks()
      return
    }
    const parsed = JSON.parse(raw)
    state.tasks = Array.isArray(parsed) ? parsed : []
  } catch {
    state.tasks = []
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks))
}

function sampleTasks() {
  const today = new Date()
  const day = (offset) => {
    const d = new Date(today)
    d.setDate(d.getDate() + offset)
    return d.toISOString().slice(0, 10)
  }
  return [
    {
      id: crypto.randomUUID(),
      title: 'Prepare quarterly report',
      notes: 'Summarize Q3 sales numbers and charts.',
      priority: 'high',
      deadline: day(2),
      completed: false,
      createdAt: Date.now() - 3000,
    },
    {
      id: crypto.randomUUID(),
      title: 'Team sync meeting',
      notes: 'Weekly alignment with the design team.',
      priority: 'medium',
      deadline: day(1),
      completed: false,
      createdAt: Date.now() - 2000,
    },
    {
      id: crypto.randomUUID(),
      title: 'Update project roadmap',
      notes: '',
      priority: 'low',
      deadline: day(-1),
      completed: false,
      createdAt: Date.now() - 1000,
    },
    {
      id: crypto.randomUUID(),
      title: 'Send invoice to client',
      notes: '',
      priority: 'medium',
      deadline: day(-3),
      completed: true,
      createdAt: Date.now() - 500,
    },
  ]
}

/* ---------- Helpers ---------- */

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

function isOverdue(task) {
  return !task.completed && !!task.deadline && task.deadline < todayISO()
}

function formatDeadline(iso) {
  const today = todayISO()
  if (iso === today) return 'Due today'
  const diffDays = Math.round(
    (new Date(iso + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000
  )
  if (diffDays === 1) return 'Due tomorrow'
  if (diffDays === -1) return 'Due yesterday'
  if (diffDays < 0) return `Overdue by ${Math.abs(diffDays)} days`
  if (diffDays <= 7) return `Due in ${diffDays} days`
  return 'Due ' + new Date(iso + 'T00:00:00').toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

function escapeHTML(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/* ---------- Rendering ---------- */

function visibleTasks() {
  const query = state.search.trim().toLowerCase()
  let tasks = state.tasks.filter((t) => {
    const matchesFilter =
      state.filter === 'all' ||
      (state.filter === 'pending' && !t.completed) ||
      (state.filter === 'completed' && t.completed) ||
      (state.filter === 'overdue' && isOverdue(t))
    const matchesSearch =
      !query ||
      t.title.toLowerCase().includes(query) ||
      (t.notes || '').toLowerCase().includes(query)
    return matchesFilter && matchesSearch
  })

  tasks.sort((a, b) => {
    if (state.sort === 'priority') {
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
        (a.deadline || '9999').localeCompare(b.deadline || '9999')
    }
    if (state.sort === 'deadline') {
      return (a.deadline || '9999').localeCompare(b.deadline || '9999')
    }
    return b.createdAt - a.createdAt
  })

  return tasks
}

function render() {
  const tasks = visibleTasks()

  els.list.innerHTML = tasks.map((task) => {
    const overdue = isOverdue(task)
    const deadlineBadge = task.deadline
      ? `<span class="badge badge-deadline${overdue ? ' overdue' : ''}">${escapeHTML(formatDeadline(task.deadline))}</span>`
      : ''
    const notesHTML = task.notes
      ? `<p class="task-notes">${escapeHTML(task.notes)}</p>`
      : ''
    return `
      <li class="task-item${task.completed ? ' is-completed' : ''}${overdue ? ' is-overdue' : ''}" data-id="${task.id}">
        <div class="task-content">
          <span class="task-title">${escapeHTML(task.title)}</span>
          ${notesHTML}
          <div class="task-meta">
            <span class="badge badge-priority-${task.priority}">${task.priority}</span>
            ${deadlineBadge}
          </div>
        </div>
        <div class="task-actions">
          <button type="button" class="icon-btn done" data-action="toggle" title="${task.completed ? 'Mark as pending' : 'Mark as completed'}" aria-label="Toggle completion">✓</button>
          <button type="button" class="icon-btn edit" data-action="edit" title="Edit task" aria-label="Edit task">✎</button>
          <button type="button" class="icon-btn delete" data-action="delete" title="Delete task" aria-label="Delete task">✕</button>
        </div>
      </li>`
  }).join('')

  els.empty.classList.toggle('hidden', tasks.length > 0)

  const total = state.tasks.length
  const completed = state.tasks.filter((t) => t.completed).length
  const overdue = state.tasks.filter(isOverdue).length
  els.statTotal.textContent = total
  els.statPending.textContent = total - completed
  els.statCompleted.textContent = completed
  els.statOverdue.textContent = overdue
}

/* ---------- Actions ---------- */

function addOrUpdateTask(e) {
  e.preventDefault()
  const title = els.title.value.trim()
  if (!title) return

  const data = {
    title,
    notes: els.notes.value.trim(),
    priority: els.priority.value,
    deadline: els.deadline.value || null,
  }

  if (state.editingId) {
    const task = state.tasks.find((t) => t.id === state.editingId)
    if (task) Object.assign(task, data)
    exitEditMode()
  } else {
    state.tasks.unshift({
      id: crypto.randomUUID(),
      completed: false,
      createdAt: Date.now(),
      ...data,
    })
    els.form.reset()
    els.priority.value = 'medium'
  }

  saveTasks()
  render()
}

function startEdit(id) {
  const task = state.tasks.find((t) => t.id === id)
  if (!task) return
  state.editingId = id
  els.taskId.value = id
  els.title.value = task.title
  els.notes.value = task.notes || ''
  els.priority.value = task.priority
  els.deadline.value = task.deadline || ''
  els.formTitle.textContent = 'Edit task'
  els.submitBtn.textContent = 'Save changes'
  els.cancelEdit.classList.remove('hidden')
  els.title.focus()
}

function exitEditMode() {
  state.editingId = null
  els.taskId.value = ''
  els.form.reset()
  els.priority.value = 'medium'
  els.formTitle.textContent = 'Add a new task'
  els.submitBtn.textContent = 'Add task'
  els.cancelEdit.classList.add('hidden')
}

function deleteTask(id) {
  const task = state.tasks.find((t) => t.id === id)
  if (!task) return
  if (!window.confirm(`Delete "${task.title}"?`)) return
  state.tasks = state.tasks.filter((t) => t.id !== id)
  if (state.editingId === id) exitEditMode()
  saveTasks()
  render()
}

function toggleTask(id) {
  const task = state.tasks.find((t) => t.id === id)
  if (!task) return
  task.completed = !task.completed
  saveTasks()
  render()
}

/* ---------- Events ---------- */

els.form.addEventListener('submit', addOrUpdateTask)
els.cancelEdit.addEventListener('click', exitEditMode)

els.list.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]')
  if (!btn) return
  const id = btn.closest('.task-item').dataset.id
  if (btn.dataset.action === 'toggle') toggleTask(id)
  if (btn.dataset.action === 'edit') startEdit(id)
  if (btn.dataset.action === 'delete') deleteTask(id)
})

els.search.addEventListener('input', () => {
  state.search = els.search.value
  render()
})

document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    document.querySelector('.chip.is-active').classList.remove('is-active')
    chip.classList.add('is-active')
    state.filter = chip.dataset.filter
    render()
  })
})

els.sort.addEventListener('change', () => {
  state.sort = els.sort.value
  render()
})

els.themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = next
  localStorage.setItem(THEME_KEY, next)
  els.themeToggle.textContent = next === 'dark' ? 'Light mode' : 'Dark mode'
})

/* ---------- Init ---------- */

function init() {
  const savedTheme = localStorage.getItem(THEME_KEY)
  if (savedTheme === 'dark') {
    document.documentElement.dataset.theme = 'dark'
    els.themeToggle.textContent = 'Light mode'
  }
  loadTasks()
  render()
}

init()
