// TEST FIXTURE — Deliberately vulnerable for audit testing
// Contains: S1 (SQL injection), S5 (hardcoded secret), S6 (missing auth),
// S9 (insecure deserialization), S19 (no rate limiting),
// R1 (missing try/catch), R2 (empty catch), O5 (console.log)

import { db } from '../lib/database'

const JWT_SECRET = 'super-secret-key-12345' // S5: Hardcoded secret

// S6: No authentication middleware on this endpoint
export async function loginHandler(req: any) {
  // S9: Insecure deserialization — no validation on body
  const { email, password } = req.body

  // S1: SQL injection via string concatenation
  const query = `SELECT * FROM users WHERE email = '${email}' AND password = '${password}'`
  const user = await db.raw(query)

  if (!user) {
    return { status: 401, body: { error: 'Invalid' } }
  }

  // O5: Console instead of structured logger
  console.log('User logged in:', email)

  return { status: 200, body: { token: 'jwt-token', user } }
}

// S19: No rate limiting on password reset
export async function resetPassword(req: any) {
  const { email } = req.body

  // R1: Missing try/catch on async operation
  const result = await db.query('UPDATE users SET reset_token = $1 WHERE email = $2', [
    Math.random().toString(36), // S14: Insecure randomness for security token
    email
  ])

  return { status: 200, body: { ok: true } }
}

// R2: Empty catch block
export async function deleteAccount(req: any) {
  try {
    await db.query('DELETE FROM users WHERE id = $1', [req.params.id])
  } catch (e) {}

  return { status: 200, body: { ok: true } }
}
