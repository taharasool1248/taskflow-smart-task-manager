import './style.css'

const THEME_KEY = 'taskflow.theme'
const API = {
  me: '/api/auth/me',
  login: '/api/auth/login',
  register: '/api/auth/register',
  logout: '/api/auth/logout',
  tasks: '/api/tasks',
}

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }

const state = {
  tasks: [],
  filter: 'all',
  search: '',
  sort: 'created',
  editingId: null,
  user: null,
}

const els = {
  // auth
  authPanel: document.getElementById('auth-panel'),
  authMessage: document.getElementById('auth-message'),
  loginForm: document.getElementById('login-form'),
  registerForm: document.getElementById('register-form'),
  logoutBtn: document.getElementById('logout-btn'),
  offlineWarning: document.getElementById('offline-warning'),
  // dashboard
  dashboard: document.getElementById('dashboard'),
  footerUser: document.getElementById('footer-user'),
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

/* ---------- API helpers ---------- */

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: options.body ? { 'Content-Type': 'application/json' } : {},
    credentials: 'same-origin',
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  if (res.status === 401 && state.user) {
    // Session expired mid-use: show sign-in again.
    state.user = null
    updateAuthView()
    throw new Error('Your session expired. Please sign in again.')
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
  return data
}

/* ---------- Task helpers ---------- */

function normalizeTask(t) {
  // The API stores title only; priority/deadline/notes stay as local extras until saved.
  return {
    id: t.id,
    title: t.title,
    completed: !!t.completed,
    createdAt: t.created_at ? Date.parse(t.created_at) : Date.now(),
    priority: t.priority || 'medium',
    deadline: t.deadline || null,
    notes: t.notes || '',
  }
}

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

function updateAuthView() {
  const signedIn = !!state.user
  els.authPanel.classList.toggle('hidden', signedIn)
  els.offlineWarning.classList.add('hidden')
  els.dashboard.classList.toggle('hidden', !signedIn)
  els.logoutBtn.classList.toggle('hidden', !signedIn)
  els.footerUser.textContent = signedIn ? `Signed in as ${state.user.name}` : ''
  if (signedIn) render()
}

function showAuthMessage(text, ok = false) {
  els.authMessage.textContent = text
  els.authMessage.classList.toggle('success', ok)
  els.authMessage.classList.remove('hidden')
}

function hideAuthMessage() {
  els.authMessage.classList.add('hidden')
}

/* ---------- Auth actions ---------- */

async function handleLogin(e) {
  e.preventDefault()
  hideAuthMessage()
  const email = document.getElementById('login-email').value.trim()
  const password = document.getElementById('login-password').value
  try {
    const data = await api(API.login, { method: 'POST', body: { email, password } })
    state.user = data.user
    await loadTasks()
    updateAuthView()
  } catch (err) {
    showAuthMessage(err.message)
  }
}

async function handleRegister(e) {
  e.preventDefault()
  hideAuthMessage()
  const name = document.getElementById('register-name').value.trim()
  const email = document.getElementById('register-email').value.trim()
  const password = document.getElementById('register-password').value
  try {
    const data = await api(API.register, { method: 'POST', body: { name, email, password } })
    state.user = data.user
    await loadTasks()
    updateAuthView()
    showAuthMessage('Account created. Welcome, ' + data.user.name + '!', true)
    setTimeout(hideAuthMessage, 2500)
  } catch (err) {
    showAuthMessage(err.message)
  }
}

async function handleLogout() {
  try {
    await api(API.logout, { method: 'POST' })
  } catch {
    // Even if the request fails, clear the local view.
  }
  state.user = null
  state.tasks = []
  updateAuthView()
}

async function checkSession() {
  try {
    const data = await api(API.me)
    state.user = data.user
    await loadTasks()
  } catch {
    state.user = null
  }
  updateAuthView()
}

/* ---------- Task actions ---------- */

async function loadTasks() {
  const data = await api(API.tasks)
  state.tasks = data.tasks.map(normalizeTask)
}

async function addOrUpdateTask(e) {
  e.preventDefault()
  const title = els.title.value.trim()
  if (!title) return

  if (state.editingId) {
    const task = state.tasks.find((t) => t.id === state.editingId)
    if (task) {
      task.title = title
      task.notes = els.notes.value.trim()
      task.priority = els.priority.value
      task.deadline = els.deadline.value || null
    }
    exitEditMode()
    render()
    return
  }

  try {
    const data = await api(API.tasks, { method: 'POST', body: { title } })
    state.tasks.unshift(normalizeTask(data.task))
    els.form.reset()
    els.priority.value = 'medium'
    render()
  } catch (err) {
    window.alert(err.message)
  }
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

async function deleteTask(id) {
  const task = state.tasks.find((t) => t.id === id)
  if (!task) return
  if (!window.confirm(`Delete "${task.title}"?`)) return
  try {
    await api(`${API.tasks}/${id}`, { method: 'DELETE' })
    state.tasks = state.tasks.filter((t) => t.id !== id)
    if (state.editingId === id) exitEditMode()
    render()
  } catch (err) {
    window.alert(err.message)
  }
}

async function toggleTask(id) {
  const task = state.tasks.find((t) => t.id === id)
  if (!task) return
  const next = !task.completed
  try {
    await api(`${API.tasks}/${id}`, { method: 'PUT', body: { completed: next } })
    task.completed = next
    render()
  } catch (err) {
    window.alert(err.message)
  }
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

document.querySelectorAll('[data-filter]').forEach((chip) => {
  chip.addEventListener('click', () => {
    document.querySelector('[data-filter].is-active').classList.remove('is-active')
    chip.classList.add('is-active')
    state.filter = chip.dataset.filter
    render()
  })
})

document.querySelectorAll('[data-auth-tab]').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelector('[data-auth-tab].is-active').classList.remove('is-active')
    tab.classList.add('is-active')
    els.loginForm.classList.toggle('hidden', tab.dataset.authTab !== 'login')
    els.registerForm.classList.toggle('hidden', tab.dataset.authTab !== 'register')
    hideAuthMessage()
  })
})

els.loginForm.addEventListener('submit', handleLogin)
els.registerForm.addEventListener('submit', handleRegister)
els.logoutBtn.addEventListener('click', handleLogout)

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

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY)
  if (savedTheme === 'dark') {
    document.documentElement.dataset.theme = 'dark'
    els.themeToggle.textContent = 'Light mode'
  }
}

async function init() {
  initTheme()
  try {
    await checkSession()
  } catch {
    state.user = null
    updateAuthView()
    els.offlineWarning.classList.remove('hidden')
  }
}

init()
