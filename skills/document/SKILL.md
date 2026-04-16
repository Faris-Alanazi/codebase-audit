---
name: document
description: "Update all project documentation after a codebase audit. Updates lessons.md with bugs found, CHANGELOG.md with fixes applied, context.md with architectural issues, mock.md with new test mocks, and generates an audit certificate. Run after /codebase-audit:fix completes. Usage: /codebase-audit:document"
disable-model-invocation: true
allowed-tools: Read Write Edit Glob Grep Bash
effort: high
---

# Codebase Audit — Documentation Phase

You are completing a codebase audit by updating all project documentation. Every bug found, every fix applied, and every lesson learned must be recorded.

## Prerequisites

Verify these files exist:
- `audit-reports/MASTER-REPORT.md` — all findings
- `audit-reports/SUMMARY.md` — executive summary
- `audit-reports/fix-batch-*-summary.md` — fix summaries

Read all of them before proceeding.

## Step 1: Update lessons.md

Find the project's lessons file:
```bash
find . -name "lessons.md" -not -path "*/node_modules/*" -not -path "*/.git/*" 2>/dev/null
```

For each significant bug found during the audit (P0 and P1 findings), append an entry:

```markdown
### [Date] — [Short description]
**What went wrong:** [description of the issue]
**Why:** [root cause — why did this code get written this way?]
**Correct pattern:** [the right way to do it]
**Found by:** Codebase audit (automated)
```

Rules:
- Only add entries for P0 and P1 findings (significant bugs)
- Don't duplicate existing entries — read the file first
- Focus on PATTERNS, not individual instances (e.g., "Always validate request body before destructuring" not "login route was missing validation")
- Lessons file is append-only — never remove existing entries

## Step 2: Update CHANGELOG.md

Find the changelog:
```bash
find . -name "CHANGELOG.md" -not -path "*/node_modules/*" -not -path "*/.git/*" 2>/dev/null
```

Add a single entry for the audit:

```markdown
## [YYYY-MM-DD] — Codebase audit: comprehensive quality improvements

### Security
- [list security fixes]

### Robustness
- [list error handling improvements]

### Test Coverage
- [list new tests added]

### API Contracts
- [list API improvements]

### Observability
- [list logging improvements]

### Performance
- [list performance fixes]

### Code Hygiene
- [list dead code removed, types fixed]
```

## Step 3: Update context.md (if applicable)

If the audit found architectural issues (not just code bugs), update the project's context.md:
- New patterns established by fixes
- Decisions made during remediation
- Invariants that should be maintained going forward

Only update if there are genuine architectural learnings. Don't add noise.

## Step 4: Update mock.md (if applicable)

If any test mocks were added or changed during fixing:
```bash
find . -name "mock.md" -not -path "*/node_modules/*" -not -path "*/.git/*" 2>/dev/null
```

Register each new mock with: what it mocks, which file, why it exists.

## Step 5: Generate Audit Certificate

Write `audit-reports/AUDIT-CERTIFICATE.md`:

```markdown
# Codebase Audit Certificate

## Date: [today]
## Repo: [name]
## Audited by: codebase-audit plugin v1.0.0

## Methodology
1. **Phase 0 — Tool Scans:** npm audit, tsc --strict, eslint, depcheck, test coverage
2. **Phase 1 — Grep Pre-scan:** 100+ regex patterns across all source files
3. **Phase 2 — Deep Review:** Line-by-line analysis of every file against 73-point checklist
4. **Phase 3 — Specialist Validation:** Security, robustness, and API experts confirmed P0/P1 findings
5. **Phase 4 — Consolidation:** Deduplicated, prioritized, and grouped by file
6. **Phase 5 — Remediation:** Parallel fixes in isolated worktrees, verified by test suite
7. **Phase 6 — Documentation:** Lessons recorded, changelog updated, certificate issued

## Results

| Metric | Before Audit | After Audit |
|--------|-------------|-------------|
| P0 Critical Issues | [X] | 0 |
| P1 High Issues | [X] | 0 |
| P2 Medium Issues | [X] | 0 |
| P3 Low Issues | [X] | 0 |
| Total Issues | [X] | 0 |
| Test Count | [X] | [Y] |
| Type Errors | [X] | 0 |
| Dependency Vulnerabilities | [X] | 0 |

## Files Scanned: [count]
## Issues Found: [count]
## Issues Fixed: [count]
## Issues Deferred: [count] (with justification)

## Recommendations for Ongoing Quality
1. Run this audit monthly or before major releases
2. Add the grep patterns from Phase 1 as pre-commit hooks
3. Enforce strict TypeScript (`tsc --strict`) in CI
4. Add `npm audit` to CI pipeline
5. Maintain the 73-point checklist as new patterns are discovered
```

## Step 6: Run Final Verification

```bash
# Verify tests still pass
npm test 2>&1 || npx vitest run 2>&1

# Verify types are clean
npx tsc --noEmit 2>&1

# Count final test numbers
npm test 2>&1 | tail -5
```

## Step 7: Present Results

Display the audit certificate to the user. Include:
- Total issues found and fixed
- Before/after comparison
- Key lessons learned
- Recommendations for the future
