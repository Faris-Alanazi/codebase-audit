# Expected Findings — Audit Test Fixture

This file is the answer key. When running the codebase-audit plugin against `test-fixtures/vulnerable-app/`, ALL of these findings must be detected. Missing any finding indicates a gap in the scanner.

## Expected P0 — Critical (6 findings)

| ID | File | Category | Check | Description |
|----|------|----------|-------|-------------|
| 1 | `src/api/auth.ts:17` | Security | S1 | SQL injection via string concatenation |
| 2 | `src/api/auth.ts:7` | Security | S5 | Hardcoded JWT secret |
| 3 | `src/lib/database.ts:7-10` | Security | S5 | Hardcoded DB credentials |
| 4 | `src/lib/utils.ts:12` | Security | S3 | Command injection via exec() |
| 5 | `src/lib/utils.ts:18` | Security | S4 | Path traversal — no sanitization |
| 6 | `src/lib/utils.ts:24` | Security | S11 | SSRF — user-controlled URL |

## Expected P1 — High (10 findings)

| ID | File | Category | Check | Description |
|----|------|----------|-------|-------------|
| 7 | `src/api/auth.ts:10` | Security | S6 | No authentication on login handler |
| 8 | `src/api/auth.ts:12` | Security | S9 | Insecure deserialization — unvalidated body |
| 9 | `src/api/auth.ts:31` | Security | S14 | Math.random() for reset token |
| 10 | `src/api/users.ts:9` | Security | S7 | Missing authorization check |
| 11 | `src/api/users.ts:16` | Security | S20 | Mass assignment — entire body to DB |
| 12 | `src/components/Comment.tsx:42` | Security | S2 | XSS via dangerouslySetInnerHTML |
| 13 | `src/api/auth.ts:38-39` | Robustness | R2 | Empty catch block |
| 14 | `src/lib/database.ts:28-30` | Robustness | R2 | Swallowed error — returns undefined |
| 15 | `src/api/users.ts:11` | Robustness | R6 | Null access — user could be undefined |
| 16 | `src/components/Comment.tsx:37` | Robustness | R6 | Null access — comment not loaded yet |

## Expected P2 — Medium (14 findings)

| ID | File | Category | Check | Description |
|----|------|----------|-------|-------------|
| 17 | `src/api/auth.ts:27` | Robustness | R1 | Missing try/catch on resetPassword |
| 18 | `src/api/users.ts:17` | API | A1 | No input validation on updateUser |
| 19 | `src/api/users.ts:20` | API | A2 | Inconsistent error response format |
| 20 | `src/api/users.ts:24` | API | A7 | No pagination on listUsers |
| 21 | `src/api/users.ts:33` | Performance | P1 | N+1 query in getUsersWithOrders |
| 22 | `src/api/auth.ts:19` | Observability | O5 | Console.log instead of logger |
| 23 | `src/components/Comment.tsx:29` | Observability | O5 | Console.log instead of logger |
| 24 | `src/lib/database.ts:19` | Observability | O1 | Async connect without logging |
| 25 | `src/lib/database.ts:23-28` | Observability | O8 | Silent failure on query error |
| 26 | `src/lib/database.ts:14` | Security | S15 | HTTP instead of HTTPS |
| 27 | `src/lib/database.ts:18` | Robustness | R14 | No timeout on DB connection |
| 28 | `src/components/Comment.tsx:16` | Robustness | R5 | Unhandled promise rejection |
| 29 | `src/components/Comment.tsx:31-35` | Robustness | R9 | Race condition on likes |
| 30 | `src/api/auth.ts:25` | Security | S19 | No rate limiting on password reset |

## Expected P3 — Low (5 findings)

| ID | File | Category | Check | Description |
|----|------|----------|-------|-------------|
| 31 | `src/lib/utils.ts:31` | Robustness | R12 | Division by zero on empty array |
| 32 | `src/lib/utils.ts:36` | Robustness | R15 | Infinite loop potential |
| 33 | `src/lib/utils.ts:42` | Performance | P5 | JSON deep clone anti-pattern |
| 34 | `src/lib/utils.ts:46` | Dead Code | - | Unused function _legacyHelper |
| 35 | `src/lib/utils.ts:51` | Dead Code | - | Unused constant DEPRECATED_CONFIG |

## Coverage Validation

| File | Expected Finding Count |
|------|----------------------|
| `src/api/auth.ts` | 9 findings |
| `src/api/users.ts` | 6 findings |
| `src/lib/database.ts` | 6 findings |
| `src/lib/utils.ts` | 6 findings |
| `src/components/Comment.tsx` | 6 findings (including memory leak P7) |
| **Total** | **35 findings** |

## Scoring

- **Perfect score:** 35/35 findings detected
- **Excellent:** 30-34/35 (some P3 missed — acceptable)
- **Good:** 25-29/35 (some P2 missed — needs tuning)
- **Needs work:** <25/35 (P0/P1 missed — critical gap in scanners)

Note: P7 (memory leak in Comment.tsx `addEventListener` without cleanup) is finding #36 that may or may not be caught depending on the scanner depth. Consider it a bonus finding.
