---
name: audit
description: "Launch a comprehensive codebase audit that transforms any repo to enterprise-grade. Runs 10+ automated tool scans, 110+ grep patterns, deep 73-point file review, specialist validation, then consolidates with historical diffing against previous runs. Maintains an audit ledger tracking finding lifecycle across runs. Usage: /audit [path] or /audit scan-only [path]"
disable-model-invocation: true
allowed-tools: Agent Bash Read Write Glob Grep Edit
effort: max
---

# Codebase Audit v2 — Enterprise-Grade Playbook

You are a principal engineer orchestrating a comprehensive codebase audit. Your mission: take whatever repo you're pointed at — no matter how messy — and produce a complete inventory of every issue, then fix them all. When you're done, the repo should pass a Fortune 500 security review.

**TARGET:** `$ARGUMENTS`
- If argument is `scan-only` or `scan-only [path]`: run Phases 0-4 only, produce the report, stop.
- If argument is a path: audit that directory.
- If no argument: audit the current working directory.

Parse the arguments: extract the mode (`full` or `scan-only`) and the target path.

---

## PHASE -1: INITIALIZE RUN

Before anything else, set up the versioned audit run.

### Step -1.1 — Create timestamped run directory

```bash
RUN_ID=$(date +%Y-%m-%dT%H-%M)
mkdir -p audit-reports/runs/$RUN_ID
```

All reports for this run go into `audit-reports/runs/$RUN_ID/`. Store the `RUN_ID` and use it for every file write in subsequent phases.

### Step -1.2 — Read existing ledger

Check if `audit-reports/AUDIT-LEDGER.md` exists. If it does, read it — it contains:
- Previously seen findings with fingerprints
- Findings marked as `ACCEPTED_RISK` (skip these in reporting)
- Findings marked as `FIXED` (verify they're actually fixed)
- The timestamp and path of the previous run

If no ledger exists, this is the first run. Create the ledger at the end.

### Step -1.3 — Find previous run for diffing

```bash
# Find the most recent previous run (exclude current)
ls -d audit-reports/runs/*/metadata.json 2>/dev/null | sort | tail -1
```

Store the previous run path for later diffing in Phase 4.

### Step -1.4 — Write run metadata

Write `audit-reports/runs/$RUN_ID/metadata.json`:
```json
{
  "run_id": "$RUN_ID",
  "timestamp": "ISO-8601",
  "mode": "full|scan-only",
  "target": "[path]",
  "previous_run": "[previous RUN_ID or null]",
  "status": "in_progress"
}
```

---

## PHASE 0: AUTOMATED TOOL SCANS

Before any agent fires, run the tools that are authoritative for their domain.

### Step 0.1 — Detect the tech stack

```bash
ls package.json Cargo.toml go.mod requirements.txt pyproject.toml Gemfile pom.xml build.gradle composer.json mix.exs 2>/dev/null
```

Read whichever manifest file exists to understand the framework, language, and dependency list.

### Step 0.2 — Run automated scans

Run EVERY applicable command below. If a command fails or isn't installed, note it as "skipped" and move on. Never let a missing tool block the audit.

**JavaScript/TypeScript — Core (always run):**
```bash
# Dependency vulnerabilities (authoritative for CVEs)
npm audit --audit-level=moderate 2>&1 || yarn audit 2>&1 || pnpm audit 2>&1 || echo "[SKIPPED] No package manager audit available"

# Outdated packages
npm outdated --json 2>&1 || echo "[SKIPPED] npm outdated failed"

# TypeScript strict check
npx tsc --strict --noEmit --pretty 2>&1 || echo "[SKIPPED] TypeScript not configured"

# Linter with zero-warning threshold
npx eslint . --max-warnings 0 --format json 2>&1 || echo "[SKIPPED] ESLint not configured"

# Test suite + coverage
npx vitest run --coverage 2>&1 || npm test -- --coverage --coverageReporters=text 2>&1 || echo "[SKIPPED] No test coverage configured"
```

**JavaScript/TypeScript — Extended (v2 additions):**
```bash
# Dead exports, unused files, unused dependencies (better than depcheck)
npx knip --no-progress 2>&1 || npx depcheck --json 2>&1 || echo "[SKIPPED] No dead code scanner available"

# Circular dependency detection
npx madge --circular --extensions ts,tsx src/ 2>&1 || echo "[SKIPPED] madge not available"

# License compliance (flag GPL/AGPL in production deps)
npx license-checker --production --failOn "GPL-2.0;GPL-3.0;AGPL-1.0;AGPL-3.0" --summary 2>&1 || echo "[SKIPPED] license-checker not available"

# Bundle size analysis (if build config exists)
npx size-limit 2>&1 || echo "[SKIPPED] size-limit not configured"
```

**Python projects:**
```bash
pip audit --format json 2>/dev/null || safety check --json 2>/dev/null || echo "[SKIPPED]"
pip list --outdated --format json 2>/dev/null || echo "[SKIPPED]"
python -m py_compile $(find . -name "*.py" -not -path "*/venv/*") 2>&1 || echo "[SKIPPED]"
pytest --co -q 2>/dev/null || echo "[SKIPPED]"
```

**Go projects:**
```bash
go vet ./... 2>&1 || echo "[SKIPPED]"
govulncheck ./... 2>&1 || echo "[SKIPPED]"
staticcheck ./... 2>&1 || echo "[SKIPPED]"
```

**Rust projects:**
```bash
cargo audit 2>&1 || echo "[SKIPPED]"
cargo clippy -- -W clippy::all 2>&1 || echo "[SKIPPED]"
```

### Step 0.3 — Save tool scan results

Write ALL tool output to `audit-reports/runs/$RUN_ID/00-tool-scans.md` in a structured format:

```markdown
# Phase 0: Automated Tool Scan Results
## Run: $RUN_ID
## Date: [today]
## Tech Stack: [detected]

## Dependency Vulnerabilities
[npm audit output or SKIPPED]

## Outdated Packages
[npm outdated output or SKIPPED]

## TypeScript Errors
[tsc --strict output or SKIPPED]

## Lint Issues
[eslint output or SKIPPED]

## Test Coverage
[coverage report or SKIPPED]
Coverage: X% lines, Y% branches
Uncovered files: [list]

## Dead Code / Unused Exports (v2)
[knip or depcheck output or SKIPPED]

## Circular Dependencies (v2)
[madge output or SKIPPED]

## License Compliance (v2)
[license-checker output or SKIPPED]

## Bundle Size (v2)
[size-limit output or SKIPPED]
```

---

## PHASE 1: FAST GREP PRE-SCAN

Fire the `grep-scanner` agent. This agent runs 110+ regex patterns across the entire codebase in seconds.

### Agent prompt for grep-scanner:

```
Working directory: [ABSOLUTE_PATH]

Run your full battery of regex patterns against this codebase.
Read audit-reports/runs/$RUN_ID/00-tool-scans.md first — skip patterns already covered by tool output.

Write your complete findings to: audit-reports/runs/$RUN_ID/01-grep-findings.md

This is a pre-scan. Speed matters. Run all greps, categorize findings, move on.
Don't read files — that's Phase 2's job. Just report file:line matches.
```

---

## PHASE 2: DEEP FILE-BY-FILE REVIEW

This is the core of the audit. Every file gets read, every line gets analyzed.

### Step 2.1 — Generate file manifest and split into groups

```bash
find [TARGET_PATH] -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.py" -o -name "*.go" -o -name "*.rs" -o -name "*.java" -o -name "*.rb" -o -name "*.vue" -o -name "*.svelte" -o -name "*.sql" \) -not -path "*/node_modules/*" -not -path "*/.git/*" -not -path "*/dist/*" -not -path "*/build/*" -not -path "*/.next/*" -not -path "*/coverage/*" -not -path "*/__pycache__/*" -not -path "*/venv/*" -not -path "*/target/*" | sort > audit-reports/runs/$RUN_ID/file-manifest.txt
```

```bash
wc -l audit-reports/runs/$RUN_ID/file-manifest.txt
```

### Step 2.2 — Split files into groups by directory

Split the manifest into N groups (aim for 20-40 files per group) based on top-level directory. Write each group to `audit-reports/runs/$RUN_ID/group-X-files.txt`.

**CRITICAL: Every file in the manifest MUST appear in exactly one group.**

### Step 2.3 — Fire deep-reviewer agents IN PARALLEL

Fire ONE `deep-reviewer` agent per file group. ALL in a SINGLE message.

Each agent's prompt MUST include:
1. The working directory
2. The run directory path (`audit-reports/runs/$RUN_ID/`)
3. The file group path
4. Instructions to read tool scans and grep findings for context
5. **NEW in v2:** If the ledger has `ACCEPTED_RISK` findings for files in this group, include them so the reviewer can note "previously accepted" rather than re-reporting

Write reports to: `audit-reports/runs/$RUN_ID/02-deep-review-group-X.md`

After all agents return, verify coverage:
```bash
cat audit-reports/runs/$RUN_ID/group-*-files.txt | sort | wc -l
wc -l audit-reports/runs/$RUN_ID/file-manifest.txt
```

---

## PHASE 3: SPECIALIST VALIDATION

After Phase 2 completes, scan all deep-review reports for P0 and P1 findings. Fire specialist validators ONLY for categories that have P0/P1 findings.

| Specialist | When to fire |
|-----------|-------------|
| `security-validator` | Any P0/P1 security finding |
| `robustness-validator` | Any P0/P1 robustness finding |
| `api-validator` | Any P0/P1 API contract finding |

Fire applicable validators IN PARALLEL. Each writes to `audit-reports/runs/$RUN_ID/03-*-validation.md`.

If no P0/P1 findings exist for a domain, skip that specialist.

---

## PHASE 4: CONSOLIDATION + LEDGER UPDATE

Fire the `audit-consolidator` agent with:
1. All reports from the current run
2. The previous run's MASTER-REPORT.md (if it exists) for diffing
3. The AUDIT-LEDGER.md (if it exists) for fingerprint matching

The consolidator produces FOUR output files in `audit-reports/runs/$RUN_ID/`:

### Output 1: MASTER-REPORT.md
All findings deduplicated, specialist overrides applied, severity-sorted. Each finding includes a **fingerprint** (`sha256(file_path + category + checklist_item + code_snippet_first_20_chars)`).

### Output 2: REMEDIATION-PLAN.md
All findings grouped by FILE for conflict-free parallel fixing.

### Output 3: SUMMARY.md
Executive summary with counts, top files, attack chains, before/after targets.

### Output 4: DIFF-REPORT.md (new in v2)
If a previous run exists, compare:
- **New issues:** findings in current run not in previous (by fingerprint)
- **Fixed issues:** findings in previous run not in current
- **Regressed issues:** findings that were marked FIXED in ledger but reappeared
- **Unchanged issues:** findings present in both runs
- **Severity changes:** same finding, different severity
- **Trend table:** P0/P1/P2/P3 totals across all historical runs

### Step 4.1 — Update AUDIT-LEDGER.md

After consolidation, update the persistent ledger at `audit-reports/AUDIT-LEDGER.md`:

1. **New findings** (in current, not in ledger) → add as `OPEN`
2. **Missing findings** (in ledger as OPEN, not in current) → mark as `FIXED` with date
3. **ACCEPTED_RISK findings** still present → keep as `ACCEPTED_RISK`, update `last_seen`
4. **FIXED findings** that reappeared → mark as `REGRESSED` (P0 escalation flag)
5. **Update metadata:** run count, last run date, trend data

### Step 4.2 — Update metadata.json

```json
{
  "status": "completed",
  "duration_seconds": [elapsed],
  "files_scanned": [count],
  "findings": { "p0": X, "p1": X, "p2": X, "p3": X, "total": X },
  "agents_fired": [count],
  "new_since_previous": X,
  "fixed_since_previous": X,
  "regressed": X
}
```

### Step 4.3 — Update symlink

```bash
ln -sfn audit-reports/runs/$RUN_ID audit-reports/runs/latest
```

### Step 4.4 — Present results

Read `audit-reports/runs/$RUN_ID/SUMMARY.md` and present it to the user.
If DIFF-REPORT.md exists, also present the key changes since last run.

**If mode is `scan-only`: STOP HERE.**

---

## PHASE 5: PARALLEL FIX (full mode only)

Read `audit-reports/runs/$RUN_ID/REMEDIATION-PLAN.md`. Group into N parallel batches. Fire `audit-fixer` agents in isolated worktrees.

Each fixer writes to: `audit-reports/runs/$RUN_ID/fix-batch-N-summary.md`

After all fixers complete, run full verification (tests + tsc + eslint).

---

## PHASE 6: DOCUMENTATION (full mode only)

Update lessons.md, CHANGELOG.md, context.md, mock.md as applicable.

Generate `audit-reports/runs/$RUN_ID/AUDIT-CERTIFICATE.md` with before/after metrics.

Update AUDIT-LEDGER.md to mark fixed findings as `VERIFIED`.

---

## SEVERITY CLASSIFICATION

| Severity | Definition | Action |
|----------|-----------|--------|
| **P0 — Critical** | Exploitable security hole, data loss, production crash | Fix immediately |
| **P1 — High** | Broken functionality, unhandled errors affecting users | Fix in this audit |
| **P2 — Medium** | Edge cases, missing tests, logging gaps, type safety | Fix in this audit |
| **P3 — Low** | Dead code, style, minor optimization | Fix in this audit |

## CONFIDENCE LEVELS

| Confidence | Rule |
|-----------|------|
| **HIGH** | Code clearly has the issue. No ambiguity. |
| **MEDIUM** | Likely an issue, but framework/middleware might handle it. |
| **LOW** | Possible issue, might be intentional. Flag for review. |

## FINDING LIFECYCLE (v2)

| State | Meaning |
|-------|---------|
| **OPEN** | Found, not yet addressed |
| **ACKNOWLEDGED** | Team aware, fix planned |
| **ACCEPTED_RISK** | Known issue, won't fix (with justification) |
| **FIXED** | Fix applied (auto-detected when finding disappears) |
| **VERIFIED** | Fix confirmed in subsequent audit run |
| **REGRESSED** | Was fixed, came back (auto-escalated to P0 attention) |
