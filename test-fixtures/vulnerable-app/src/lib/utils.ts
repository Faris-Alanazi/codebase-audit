// TEST FIXTURE — Deliberately vulnerable for audit testing
// Contains: S3 (command injection), S4 (path traversal), S11 (SSRF),
// R12 (division by zero), R15 (infinite loop potential),
// P5 (deep clone), dead code

import { exec } from 'child_process'
import fs from 'fs'
import path from 'path'

// S3: Command injection — user input in exec()
export function generateReport(filename: string) {
  exec(`cat /reports/${filename} | wc -l`, (err, stdout) => {
    console.log('Lines:', stdout)
  })
}

// S4: Path traversal — no sanitization of user input
export function readUserFile(userId: string, filename: string) {
  const filePath = path.join('/uploads', userId, filename)
  // User could pass filename = "../../etc/passwd"
  return fs.readFileSync(filePath, 'utf-8')
}

// S11: SSRF — user-controlled URL in server-side fetch
export async function fetchExternalData(url: string) {
  // No URL validation — could fetch internal services
  const response = await fetch(url)
  return response.json()
}

// R12: Division by zero
export function calculateAverage(numbers: number[]) {
  const sum = numbers.reduce((a, b) => a + b, 0)
  return sum / numbers.length // Crashes if array is empty
}

// R15: Infinite loop potential — no guaranteed exit
export function waitForCondition(check: () => boolean) {
  while (!check()) {
    // Busy wait with no timeout, sleep, or max iterations
  }
}

// P5: Deep clone anti-pattern
export function cloneData(data: any) {
  return JSON.parse(JSON.stringify(data))
}

// Dead code — unused function
function _legacyHelper() {
  return 'this is never called'
}

// Dead code — unused variable
const DEPRECATED_CONFIG = {
  oldKey: 'value',
  anotherOld: 42,
}
