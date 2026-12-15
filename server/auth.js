import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'dev_only_change_me'

export function signToken(user) {
  return jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, {
    expiresIn: '7d',
  })
}

function readToken(req) {
  const header = req.headers.authorization
  if (header && header.startsWith('Bearer ')) return header.slice(7)
  if (req.cookies && req.cookies.token) return req.cookies.token
  return null
}

export function requireAuth(req, res, next) {
  const token = readToken(req)
  if (!token) {
    res.clearCookie('token').status(401).json({ error: 'Not signed in.' })
    return
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    res.clearCookie('token').status(401).json({ error: 'Session expired. Please sign in again.' })
  }
}
