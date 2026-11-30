# Bug Ledger

## Format
- **ID**: Unique identifier
- **Severity**: Critical / High / Medium / Low
- **Location**: File and line or component
- **Status**: OPEN / FIXED / WONTFIX
- **Root Cause**: What's actually wrong
- **Repro Steps**: How to trigger it
- **Fix**: What was changed (when FIXED)

---

## Bugs Found

### BUG-001
- **Severity**: Low
- **Location**: `backend/scripts/*.py` (multiple files)
- **Status**: OPEN
- **Root Cause**: Lint errors in diagnostic scripts (unused imports, f-string formatting, import order)
- **Repro Steps**: Run `ruff check .` in backend/
- **Impact**: None - these are debug scripts not part of the application
- **Decision**: Will not fix - scripts are for development debugging only, not production code

---

## Summary
- **Total Found**: 1
- **Critical**: 0
- **High**: 0
- **Medium**: 0
- **Low**: 1
- **Fixed**: 0
- **Open**: 1
- **Won't Fix**: 0 (may become 1 after decision)

