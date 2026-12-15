import { Router } from 'express'
import { query } from './db.js'
import { requireAuth } from './auth.js'

const router = Router()
router.use(requireAuth)

router.get('/', async (req, res) => {
  try {
    const tasks = await query(
      'SELECT id, title, completed, DATE_FORMAT(created_at, "%Y-%m-%dT%H:%i:%sZ") AS created_at FROM tasks WHERE user_id = ? ORDER BY created_at DESC, id DESC',
      [req.user.id]
    )
    res.json({ tasks })
  } catch (err) {
    console.error('list tasks failed:', err.message)
    res.status(500).json({ error: 'Could not load tasks.' })
  }
})

router.post('/', async (req, res) => {
  const title = (req.body && req.body.title ? String(req.body.title) : '').trim()
  if (!title || title.length > 255) {
    res.status(400).json({ error: 'A task title of 1-255 characters is required.' })
    return
  }
  try {
    const result = await query('INSERT INTO tasks (user_id, title, completed) VALUES (?, ?, 0)', [
      req.user.id,
      title,
    ])
    const tasks = await query('SELECT id, title, completed, created_at FROM tasks WHERE id = ?', [
      result.insertId,
    ])
    res.status(201).json({ task: tasks[0] })
  } catch (err) {
    console.error('create task failed:', err.message)
    res.status(500).json({ error: 'Could not create the task.' })
  }
})

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid task id.' })
    return
  }
  const { completed } = req.body || {}
  if (typeof completed !== 'boolean') {
    res.status(400).json({ error: 'The completed field must be true or false.' })
    return
  }
  try {
    const result = await query('UPDATE tasks SET completed = ? WHERE id = ? AND user_id = ?', [
      completed ? 1 : 0,
      id,
      req.user.id,
    ])
    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Task not found.' })
      return
    }
    res.json({ ok: true })
  } catch (err) {
    console.error('update task failed:', err.message)
    res.status(500).json({ error: 'Could not update the task.' })
  }
})

router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid task id.' })
    return
  }
  try {
    const result = await query('DELETE FROM tasks WHERE id = ? AND user_id = ?', [id, req.user.id])
    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Task not found.' })
      return
    }
    res.json({ ok: true })
  } catch (err) {
    console.error('delete task failed:', err.message)
    res.status(500).json({ error: 'Could not delete the task.' })
  }
})

export default router
