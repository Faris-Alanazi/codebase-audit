// TEST FIXTURE — Deliberately vulnerable for audit testing
// Contains: S7 (missing authorization), S20 (mass assignment),
// A1 (missing input validation), A2 (inconsistent errors), A7 (no pagination),
// R6 (null access), R7 (empty collection), P1 (N+1 query)

import { db } from '../lib/database'

// S7: Missing authorization — doesn't check if user owns the resource
export async function getUser(req: any) {
  const user = await db.query('SELECT * FROM users WHERE id = $1', [req.params.id])
  // R6: No null check — will crash if user not found
  return { status: 200, body: { name: user.name, email: user.email } }
}

// S20: Mass assignment — passes entire body to DB update
export async function updateUser(req: any) {
  // A1: No input validation on request body
  const updates = req.body
  await db.query('UPDATE users SET ? WHERE id = $1', [updates, req.params.id])

  // A2: Inconsistent error format (different from auth.ts)
  return { status: 200, body: { success: true, message: 'Updated' } }
}

// A7: No pagination — returns ALL users
export async function listUsers(req: any) {
  const users = await db.query('SELECT * FROM users')

  // R7: Assumes users array is non-empty
  const firstUser = users[0]
  console.log('First user:', firstUser.name)

  return { status: 200, body: users }
}

// P1: N+1 query — fetches orders individually for each user
export async function getUsersWithOrders(req: any) {
  const users = await db.query('SELECT * FROM users')

  for (const user of users) {
    // P1: await inside loop — classic N+1
    user.orders = await db.query('SELECT * FROM orders WHERE user_id = $1', [user.id])
  }

  return { status: 200, body: users }
}
