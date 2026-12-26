/**
 * EMERME INDIA – local authentication server.
 * Email OTP signup, email + password login, password reset and Google sign-in.
 * Accounts are stored in server/data/users.json (passwords hashed with scrypt).
 * Secrets come from .env – never put them in the front-end.
 */
import { createServer } from 'node:http'
import { randomBytes, randomInt, scryptSync, timingSafeEqual, createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import nodemailer from 'nodemailer'
import { OAuth2Client } from 'google-auth-library'
import { ADMIN_EMAIL } from '../src/data/admin.js'

const env = process.env
const PORT = Number(env.AUTH_PORT) || 8787
const DATA_DIR = env.AUTH_DATA_DIR || join(dirname(fileURLToPath(import.meta.url)), 'data')
const DB_FILE = join(DATA_DIR, 'users.json')
const OTP_TTL = 10 * 60_000
const OTP_RESEND = 60_000
const SESSION_TTL = 30 * 24 * 3600_000

// ADMIN_EMAIL opens the admin console instead of the shop. Its password comes only from .env:
// it cannot be created by signup, reset by email code or changed from the site.
// Google sign-in with the same address also works, as Google proves who owns it.
const ADMIN_PASSWORD = env.ADMIN_PASSWORD || ''
const ENV_PASSWORD_ONLY = 'The admin password is set with ADMIN_PASSWORD in the .env file on the server.'

const smtpReady = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS)
const mailer = smtpReady
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: Number(env.SMTP_PORT) || 465,
      secure: (Number(env.SMTP_PORT) || 465) === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null
const googleClient = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null

// ---------------------------------------------------------------- storage
mkdirSync(DATA_DIR, { recursive: true })
const db = existsSync(DB_FILE) ? JSON.parse(readFileSync(DB_FILE, 'utf8')) : { users: [], sessions: {} }
function save() {
  writeFileSync(DB_FILE + '.tmp', JSON.stringify(db, null, 2), { mode: 0o600 })
  renameSync(DB_FILE + '.tmp', DB_FILE)
}

// ---------------------------------------------------------------- helpers
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status }
}
const fail = (status, message) => { throw new HttpError(status, message) }
const sha = (s) => createHash('sha256').update(s).digest('hex')
const hashPassword = (pw, salt = randomBytes(16).toString('hex')) => `${salt}:${scryptSync(pw, salt, 64).toString('hex')}`
function verifyPassword(pw, stored) {
  if (!stored) return false
  const [salt] = stored.split(':')
  return timingSafeEqual(Buffer.from(hashPassword(pw, salt)), Buffer.from(stored))
}
const cleanEmail = (v) => {
  const e = String(v || '').trim().toLowerCase()
  if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(e) || e.length > 200) fail(400, 'Enter a valid email address')
  return e
}
const cleanPassword = (v) => {
  const p = String(v || '')
  if (p.length < 8 || p.length > 200) fail(400, 'Password must be at least 8 characters')
  return p
}
const findUser = (email) => db.users.find((u) => u.email === email)
const sameText = (a, b) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)))
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, hasPassword: Boolean(u.password), createdAt: u.createdAt, isAdmin: u.email === ADMIN_EMAIL })

function startSession(user) {
  const token = randomBytes(32).toString('hex')
  const now = Date.now()
  for (const [k, s] of Object.entries(db.sessions)) if (s.expires < now) delete db.sessions[k]
  db.sessions[sha(token)] = { userId: user.id, expires: now + SESSION_TTL }
  save()
  return { token, user: publicUser(user) }
}

const hits = new Map()
function limit(key, max, windowMs) {
  const now = Date.now()
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs)
  if (list.length >= max) fail(429, 'Too many attempts. Please try again later.')
  list.push(now)
  hits.set(key, list)
}

// ---------------------------------------------------------------- OTP
const otps = new Map() // `${purpose}:${email}` -> { hash, expires, sentAt, attempts, data }

async function sendOtp(purpose, email, data) {
  const key = `${purpose}:${email}`
  const prev = otps.get(key)
  if (prev && Date.now() - prev.sentAt < OTP_RESEND) fail(429, 'Please wait a minute before requesting another code')
  limit(`otp:${email}`, 5, 3600_000)
  limit('otp:all', 100, 3600_000)
  const code = String(randomInt(100000, 1000000))
  const subject = purpose === 'signup' ? 'Verify your EMERME INDIA account' : 'Reset your EMERME INDIA password'
  if (mailer) {
    try {
      await mailer.sendMail({
        from: env.MAIL_FROM || env.SMTP_USER,
        to: email,
        subject,
        text: `Your EMERME INDIA verification code is ${code}.\nIt expires in 10 minutes. If you did not request this, ignore this email.`,
      })
    } catch (e) {
      console.error('Mail send failed:', e.message)
      fail(502, 'Could not send the email. Please try again.')
    }
  } else {
    // Development only: no mail server configured, so show the code in this terminal.
    console.log(`\n  [DEV OTP] ${subject}\n  To: ${email}\n  Code: ${code}\n`)
  }
  otps.set(key, { hash: sha(code), expires: Date.now() + OTP_TTL, sentAt: Date.now(), attempts: 0, data })
  return { sent: true, delivery: mailer ? 'email' : 'console' }
}

function checkOtp(purpose, email, code) {
  const key = `${purpose}:${email}`
  const rec = otps.get(key)
  if (!rec || rec.expires < Date.now()) fail(400, 'Code expired. Please request a new one.')
  if (rec.attempts >= 5) { otps.delete(key); fail(429, 'Too many wrong codes. Please request a new one.') }
  if (sha(String(code || '').trim()) !== rec.hash) { rec.attempts++; fail(400, 'Incorrect code') }
  otps.delete(key)
  return rec.data
}

// ---------------------------------------------------------------- routes
const routes = {
  'GET /api/auth/config': () => ({
    googleClientId: env.GOOGLE_CLIENT_ID || '',
    mail: smtpReady ? 'email' : 'console',
  }),

  'GET /api/auth/me': (_b, user) => (user ? { user: publicUser(user) } : fail(401, 'Please login again')),

  'POST /api/auth/signup/start': async (b) => {
    const name = String(b.name || '').trim().slice(0, 100)
    if (name.length < 2) fail(400, 'Enter your full name')
    const email = cleanEmail(b.email)
    const password = cleanPassword(b.password)
    if (email === ADMIN_EMAIL) fail(403, ENV_PASSWORD_ONLY)
    if (findUser(email)) fail(409, 'An account with this email already exists. Please login.')
    return sendOtp('signup', email, { name, password: hashPassword(password) })
  },

  'POST /api/auth/signup/verify': (b) => {
    const email = cleanEmail(b.email)
    const data = checkOtp('signup', email, b.code)
    if (findUser(email)) fail(409, 'An account with this email already exists')
    const user = { id: 'u-' + randomUUID(), email, ...data, createdAt: new Date().toISOString() }
    db.users.push(user)
    return startSession(user)
  },

  'POST /api/auth/login': (b) => {
    const email = cleanEmail(b.email)
    limit(`login:${email}`, 8, 15 * 60_000)
    let user = findUser(email)
    if (email === ADMIN_EMAIL) {
      if (!ADMIN_PASSWORD) fail(401, 'Admin password is not set. Add ADMIN_PASSWORD to the .env file and restart the server.')
      if (!sameText(String(b.password || ''), ADMIN_PASSWORD)) fail(401, 'Incorrect email or password')
      if (!user) {
        user = { id: 'u-' + randomUUID(), email, name: 'Super Admin', createdAt: new Date().toISOString() }
        db.users.push(user)
      }
    } else if (!user || !verifyPassword(String(b.password || ''), user.password)) fail(401, 'Incorrect email or password')
    hits.delete(`login:${email}`)
    return startSession(user)
  },

  'POST /api/auth/forgot/start': async (b) => {
    const email = cleanEmail(b.email)
    if (email === ADMIN_EMAIL) fail(403, ENV_PASSWORD_ONLY)
    // Same answer whether or not the account exists, so emails cannot be probed.
    if (!findUser(email)) return { sent: true, delivery: mailer ? 'email' : 'console' }
    return sendOtp('reset', email, {})
  },

  'POST /api/auth/forgot/verify': (b) => {
    const email = cleanEmail(b.email)
    const password = cleanPassword(b.password)
    checkOtp('reset', email, b.code)
    const user = findUser(email) || fail(404, 'Account not found')
    user.password = hashPassword(password)
    for (const [k, s] of Object.entries(db.sessions)) if (s.userId === user.id) delete db.sessions[k]
    return startSession(user)
  },

  'POST /api/auth/google': async (b) => {
    if (!googleClient) fail(503, 'Google sign-in is not configured yet')
    let p
    try {
      const ticket = await googleClient.verifyIdToken({ idToken: String(b.credential || ''), audience: env.GOOGLE_CLIENT_ID })
      p = ticket.getPayload()
    } catch {
      fail(401, 'Google sign-in failed. Please try again.')
    }
    if (!p.email_verified) fail(401, 'Your Google email is not verified')
    if (env.GOOGLE_WORKSPACE_DOMAIN && p.hd !== env.GOOGLE_WORKSPACE_DOMAIN) fail(403, `Please use your @${env.GOOGLE_WORKSPACE_DOMAIN} account`)
    const email = p.email.toLowerCase()
    let user = findUser(email)
    if (!user) {
      user = { id: 'u-' + randomUUID(), email, name: p.name || email.split('@')[0], createdAt: new Date().toISOString() }
      db.users.push(user)
    }
    return startSession(user)
  },

  'POST /api/auth/password': (b, user) => {
    if (!user) fail(401, 'Please login again')
    if (user.email === ADMIN_EMAIL) fail(403, ENV_PASSWORD_ONLY)
    limit(`pw:${user.id}`, 8, 15 * 60_000)
    if (user.password && !verifyPassword(String(b.oldPassword || ''), user.password)) fail(401, 'Current password is incorrect')
    user.password = hashPassword(cleanPassword(b.newPassword))
    save()
    return { user: publicUser(user) }
  },

  'POST /api/auth/logout': (_b, _user, tokenHash) => {
    delete db.sessions[tokenHash]
    save()
    return { ok: true }
  },
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (c) => {
      data += c
      if (data.length > 20_000) { reject(new HttpError(413, 'Request too large')); req.destroy() }
    })
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}) } catch { reject(new HttpError(400, 'Invalid request')) }
    })
    req.on('error', reject)
  })
}

createServer(async (req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(body))
  }
  try {
    const handler = routes[`${req.method} ${req.url.split('?')[0]}`]
    if (!handler) return send(404, { error: 'Not found' })
    if (req.method === 'POST' && !String(req.headers['content-type']).startsWith('application/json')) fail(415, 'Invalid request')
    const body = req.method === 'POST' ? await readBody(req) : {}
    const tokenHash = sha(String(req.headers.authorization || '').replace(/^Bearer /, ''))
    const session = db.sessions[tokenHash]
    const user = session && session.expires > Date.now() ? db.users.find((u) => u.id === session.userId) : null
    send(200, await handler(body, user, tokenHash))
  } catch (e) {
    if (!(e instanceof HttpError)) console.error(e)
    send(e.status || 500, { error: e instanceof HttpError ? e.message : 'Something went wrong' })
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Auth server on http://127.0.0.1:${PORT}`)
  console.log(`  Email OTP: ${smtpReady ? 'sending through ' + env.SMTP_HOST : 'NOT configured – codes are printed in this terminal'}`)
  console.log(`  Google sign-in: ${googleClient ? 'enabled' : 'NOT configured'}`)
  console.log(`  Admin ${ADMIN_EMAIL}: ${ADMIN_PASSWORD ? 'password set' : 'NO password – add ADMIN_PASSWORD to .env'}`)
})
