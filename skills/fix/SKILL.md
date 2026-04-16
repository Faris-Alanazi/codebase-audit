---
name: fix
description: "Apply fixes from a codebase audit remediation plan. Reads REMEDIATION-PLAN.md, groups issues by file, fires parallel fixer agents in isolated worktrees, verifies all tests pass, and commits changes. Run after /codebase-audit:audit produces the plan. Usage: /codebase-audit:fix [optional: path to audit-reports]"
disable-model-invocation: true
allowed-tools: Agent Bash Read Write Glob Grep Edit
effort: max
---

# Codebase Audit — Fix Phase

You are continuing a codebase audit. Phase 0-3 (scan + consolidate) have already completed. The remediation plan is ready. Your job is to execute fixes.

## Prerequisites

Verify these files exist:
- `audit-reports/REMEDIATION-PLAN.md` — the file-grouped fix plan
- `audit-reports/MASTER-REPORT.md` — detailed findings with code snippets

If they don't exist, tell the user to run `/codebase-audit:audit` first.

## Step 1: Read the Plan

Read `audit-reports/REMEDIATION-PLAN.md` in full. Understand:
- How many fix groups exist
- What's in each group
- Severity distribution

## Step 2: Run Automated Fixes First

Some fixes can be done instantly with tools:

```bash
# Fix dependency vulnerabilities (if applicable)
npm audit fix 2>&1 || echo "No npm"

# Fix lint issues automatically
npx eslint . --fix 2>&1 || echo "No ESLint"

# Remove unused dependencies (after confirmation)
# npx depcheck — review output before removing
```

Run tests after automated fixes to confirm nothing broke:
```bash
npm test 2>&1 || npx vitest run 2>&1
```

## Step 3: Fire Fixer Agents in Parallel

For each fix group in the remediation plan, fire one `audit-fixer` agent. Use `isolation: worktree` if git is available for conflict-free parallel work.

**Fire ALL fixer agents in a single message** so they run in parallel.

Each fixer's prompt must include:
1. The working directory path
2. The full list of issues for its fix group (copy from REMEDIATION-PLAN.md)
3. The detailed findings from MASTER-REPORT.md for each issue (code snippets + suggested fixes)
4. Instructions to run tests after each fix
5. The report output path: `audit-reports/fix-batch-[N]-summary.md`

## Step 4: Verify All Fixes

After ALL fixer agents complete:

```bash
# Run full test suite
npm test 2>&1 || npx vitest run 2>&1 || pytest 2>&1 || go test ./... 2>&1

# Run type checker
npx tsc --noEmit 2>&1 || echo "No TypeScript"

# Run linter
npx eslint . 2>&1 || echo "No ESLint"
```

If anything fails:
1. Read the error output
2. Identify which fix caused the regression
3. Fix the regression manually
4. Re-run verification

## Step 5: Re-scan for Remaining Issues

Run a quick validation scan:

```bash
# Check for remaining empty catches
grep -rn "catch\s*([^)]*)\s*{}\|catch\s*{}" src/ --include="*.ts" --include="*.tsx" 2>/dev/null

# Check for remaining console.log
grep -rn "console\.\(log\|warn\|error\)" src/ --include="*.ts" --include="*.tsx" 2>/dev/null | grep -v node_modules | grep -v ".test."

# Check for remaining 'any' types
grep -rn ": any\b\|as any\b" src/ --include="*.ts" --include="*.tsx" 2>/dev/null | grep -v node_modules | grep -v ".test." | grep -v ".d.ts"
```

If issues remain, fix them manually.

## Step 6: Commit

```bash
git add -A
git commit -m "fix(audit): resolve all findings from codebase audit

Applied fixes for X issues across Y files:
- P0 Critical: X fixed
- P1 High: X fixed
- P2 Medium: X fixed
- P3 Low: X fixed

Fixes include:
- [summary of fix categories]

All tests passing. Type checker clean."
```

## Step 7: Transition to Documentation

Tell the user: "All fixes applied. Run `/codebase-audit:document` to update project documentation, or I can do it now."

If the user wants full auto, proceed to documentation automatically.
