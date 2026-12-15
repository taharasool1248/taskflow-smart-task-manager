import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { query } from './db.js'
import { signToken } from './auth.js'

const router = Router()

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body || {}
  if (!name || !email || !password) {
    res.status(400).json({ error: 'Name, email and password are required.' })
    return
  }
  if (typeof password !== 'string' || password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters.' })
    return
  }
  try {
    const existing = await query('SELECT id FROM users WHERE email = ?', [email.trim().toLowerCase()])
    if (existing.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists.' })
      return
    }
    const hash = await bcrypt.hash(password, 10)
    const result = await query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name.trim(), email.trim().toLowerCase(), hash]
    )
    const user = { id: result.insertId, name: name.trim(), email: email.trim().toLowerCase() }
    res.cookie('token', signToken(user), { httpOnly: true, sameSite: 'lax' })
    res.status(201).json({ user })
  } catch (err) {
    console.error('register failed:', err.message)
    res.status(500).json({ error: 'Could not create the account. Is MySQL running?' })
  }
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {}
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' })
    return
  }
  try {
    const rows = await query('SELECT id, name, email, password_hash FROM users WHERE email = ?', [
      email.trim().toLowerCase(),
    ])
    const user = rows[0]
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      res.status(401).json({ error: 'Wrong email or password.' })
      return
    }
    res.cookie('token', signToken(user), { httpOnly: true, sameSite: 'lax' })
    res.json({ user: { id: user.id, name: user.name, email: user.email } })
  } catch (err) {
    console.error('login failed:', err.message)
    res.status(500).json({ error: 'Could not sign in. Is MySQL running?' })
  }
})

router.post('/logout', (req, res) => {
  res.clearCookie('token').json({ ok: true })
})

router.get('/me', (req, res) => {
  const header = req.headers.authorization
  if (header && header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Not signed in.' })
    return
  }
  res.status(401).json({ error: 'Not signed in.' })
})

export default router
