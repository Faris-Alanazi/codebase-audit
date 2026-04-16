# codebase-audit

![codebase-audit banner](banner.jpg)

A [Claude Code](https://docs.anthropic.com/en/docs/claude-code) plugin that transforms any codebase to enterprise-grade quality in one command.

Fires parallel AI agents to scan every line of code, then fixes everything it finds.

## Quick Start

```bash
# Clone this repo
git clone https://github.com/Faris-Alanazi/codebase-audit.git

# Run Claude Code with the plugin
claude --plugin-dir ./codebase-audit

# Scan your codebase (report only)
/codebase-audit:audit scan-only

# Full audit: scan → fix → document
/codebase-audit:audit
```

## What It Does

One command runs a 6-phase audit pipeline:

```
Phase 0: Tool Scans ────→ npm audit, tsc, eslint, knip, madge, license-checker
Phase 1: Grep Pre-Scan ─→ 110+ regex patterns (seconds)
Phase 2: Deep Review ───→ 73-point checklist per file (parallel agents)
Phase 3: Validation ────→ Security, robustness, API experts (P0/P1 only)
Phase 4: Consolidation ─→ Dedupe, prioritize, group by file, diff vs previous run
Phase 5: Parallel Fix ──→ Fix agents in isolated git worktrees
Phase 6: Documentation ─→ Lessons, changelog, audit certificate
```

### Why this architecture?

- **Tools for what tools do best.** `npm audit` finds CVEs better than any LLM.
- **Files read once, not 10 times.** Agents split by file group, not category. Each file is read by exactly one agent that checks everything.
- **Specialists only for critical findings.** Phase 3 validators fire only when P0/P1 issues exist, saving tokens.
- **Fix by file group.** Prevents merge conflicts when parallel agents fix code simultaneously.
- **Historical tracking.** Each run is timestamped. A persistent audit ledger tracks finding lifecycle across runs (OPEN → FIXED → VERIFIED → REGRESSED).

## Commands

```bash
# Full audit: scan → fix → document (zero issues left)
/codebase-audit:audit

# Audit a specific directory
/codebase-audit:audit ./src

# Scan only (produce report, don't fix)
/codebase-audit:audit scan-only

# Apply fixes from an existing audit report
/codebase-audit:fix

# Update documentation after fixes
/codebase-audit:document
```

## What Gets Scanned (73-Point Checklist)

| Category | Checks | Examples |
|----------|--------|---------|
| **Security** | 20 | SQL injection, XSS, auth bypass, exposed secrets, CSRF, SSRF, open redirects |
| **Robustness** | 15 | Missing try/catch, empty catches, null access, race conditions, infinite loops |
| **Test Quality** | 10 | Untested functions, missing scenarios, inaccurate mocks, async test issues |
| **API Contracts** | 10 | Missing validation, inconsistent errors, no rate limiting, no pagination |
| **Observability** | 8 | Missing logging, wrong log levels, silent failures, no correlation IDs |
| **Performance** | 10 | N+1 queries, memory leaks, unbounded loops, deep clone anti-patterns |

## Phase 0: Automated Tool Scans

The plugin auto-detects your tech stack and runs every applicable tool:

**JavaScript/TypeScript (deep coverage):**
| Tool | What it catches |
|------|----------------|
| `npm audit` | Dependency vulnerabilities (CVEs) |
| `tsc --strict` | Type errors |
| `eslint --max-warnings 0` | Lint violations |
| `vitest/jest --coverage` | Test coverage gaps |
| `knip` | Dead exports, unused files, unused dependencies |
| `madge --circular` | Circular dependency chains |
| `license-checker` | GPL/AGPL license compliance |
| `size-limit` | Bundle size analysis |

**Also supports** (basic coverage): Python, Go, Rust, Java, Ruby.

## Audit Reports & Historical Tracking

Each run creates a timestamped directory with full reports:

```
audit-reports/
├── AUDIT-LEDGER.md              ← Persistent across all runs
├── runs/
│   ├── 2026-04-16T19-07/        ← First run
│   │   ├── 00-tool-scans.md
│   │   ├── 01-grep-findings.md
│   │   ├── 02-deep-review-group-*.md
│   │   ├── 03-*-validation.md
│   │   ├── MASTER-REPORT.md
│   │   ├── REMEDIATION-PLAN.md
│   │   ├── SUMMARY.md
│   │   └── metadata.json
│   ├── 2026-04-17T10-30/        ← Second run
│   │   ├── ... (same structure)
│   │   └── DIFF-REPORT.md       ← What changed since last run
│   └── latest -> 2026-04-17T10-30/
```

### Audit Ledger

The `AUDIT-LEDGER.md` tracks every finding across runs:

| State | Meaning |
|-------|---------|
| **OPEN** | Found, not yet addressed |
| **ACKNOWLEDGED** | Team aware, fix planned |
| **ACCEPTED_RISK** | Known issue, won't fix (with justification) |
| **FIXED** | Fix applied (auto-detected when finding disappears) |
| **VERIFIED** | Fix confirmed in subsequent run |
| **REGRESSED** | Was fixed, came back (auto-flagged for attention) |

### Diff Reports

When you run the audit again, it automatically compares against the previous run:
- **New issues** found since last run
- **Fixed issues** that disappeared
- **Regressed issues** that were fixed but came back
- **Trend table** showing P0/P1/P2/P3 counts over time

## Agents

| Agent | Role | Model | When |
|-------|------|-------|------|
| `grep-scanner` | 110+ regex patterns | Sonnet | Phase 1 (always) |
| `deep-reviewer` | 73-point line-by-line analysis | Opus | Phase 2 (N instances parallel) |
| `security-validator` | Confirms security P0/P1 | Opus | Phase 3 (if needed) |
| `robustness-validator` | Confirms robustness P0/P1 | Opus | Phase 3 (if needed) |
| `api-validator` | Confirms API P0/P1 | Opus | Phase 3 (if needed) |
| `audit-consolidator` | Merges, deduplicates, diffs | Opus | Phase 4 (always) |
| `audit-fixer` | Applies fixes in worktrees | Opus | Phase 5 (N instances parallel) |

## Severity Levels

| Level | Definition |
|-------|-----------|
| **P0 — Critical** | Exploitable security hole, data loss, production crash |
| **P1 — High** | Broken functionality, unhandled errors affecting users |
| **P2 — Medium** | Edge cases, missing tests, logging gaps, type safety |
| **P3 — Low** | Dead code, style, minor optimization |

## Real-World Results

Tested on a production two-repo workspace (Next.js + React, 201 files):

| Metric | Result |
|--------|--------|
| Files scanned | 201 |
| Total findings | 133 |
| P0 Critical | 5 (including stored XSS attack chain) |
| P1 High | 27 |
| False positive rate | 3.3% (6 dismissed by specialists) |
| Specialists escalated | 1 finding (P1 → P0) |
| New findings by specialists | 2 (missed by deep reviewers) |

## Test Fixtures

The `test-fixtures/vulnerable-app/` directory contains a deliberately buggy app with 35 planted issues across all categories. Use it to validate the scanner catches everything:

```bash
/codebase-audit:audit scan-only ./test-fixtures/vulnerable-app
```

Then compare results against `test-fixtures/vulnerable-app/expected-findings.md`.

## Installation Options

**Option 1: Plugin flag (per-session)**
```bash
claude --plugin-dir ./codebase-audit
```

**Option 2: Copy to ~/.claude/ (permanent)**
```bash
cp agents/*.md ~/.claude/agents/
mkdir -p ~/.claude/skills/audit ~/.claude/skills/fix ~/.claude/skills/document
cp skills/audit/SKILL.md ~/.claude/skills/audit/
cp skills/fix/SKILL.md ~/.claude/skills/fix/
cp skills/document/SKILL.md ~/.claude/skills/document/
```

With Option 2, commands become `/audit`, `/fix`, `/document` (no namespace prefix).

## Requirements

- [Claude Code](https://docs.anthropic.com/en/docs/claude-code) CLI or VS Code extension
- Claude Opus model recommended for deep review agents
- Node.js for JS/TS tool scans (npm, npx)

## Contributing

1. Run the audit on your own codebase
2. Note any false positives or missed issues
3. Add grep patterns for missed issues to `agents/grep-scanner.md`
4. Add checklist items to `agents/deep-reviewer.md`
5. Submit a PR

## License

MIT
