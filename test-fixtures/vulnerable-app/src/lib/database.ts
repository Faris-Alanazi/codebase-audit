// TEST FIXTURE — Deliberately vulnerable for audit testing
// Contains: S5 (hardcoded credentials), S15 (HTTP not HTTPS),
// R14 (no timeout), O1 (async without logging), O8 (silent failure)

// S5: Hardcoded database credentials
const DB_HOST = 'production-db.example.com'
const DB_USER = 'admin'
const DB_PASSWORD = 'P@ssw0rd123!'
const DB_NAME = 'tourly_prod'

// S15: HTTP instead of HTTPS for database connection
const connectionString = `http://${DB_USER}:${DB_PASSWORD}@${DB_HOST}/${DB_NAME}`

class Database {
  private connection: any

  // R14: No timeout on database connection
  async connect() {
    // O1: Async operation without any logging
    this.connection = await fetch(connectionString)
  }

  // O8: Silent failure — errors are caught but no trace
  async query(sql: string, params?: any[]) {
    try {
      return await this.connection.execute(sql, params)
    } catch (e) {
      // R2 + O3: Empty-ish catch — swallows error, returns undefined
      return undefined
    }
  }

  // S1: Raw SQL execution — enables injection if called with user input
  async raw(sql: string) {
    return await this.connection.execute(sql)
  }
}

export const db = new Database()
