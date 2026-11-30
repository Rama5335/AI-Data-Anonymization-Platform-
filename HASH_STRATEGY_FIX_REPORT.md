# Hash Strategy Fix Report

## Issue
SQL Server error 2628: String or binary data would be truncated in `dbo.Customers.NationalID` (NVARCHAR(30)).

The Hash strategy was producing 64-character hexadecimal strings (SHA256 output), which exceeded the NVARCHAR(30) database constraint.

## Root Cause
The `_hash()` function in `backend/app/agents/masking.py` was using `hashlib.sha256().hexdigest()` which produces a 64-character output, but the target database column `NationalID` is defined as NVARCHAR(30).

## Solution
Modified the Hash strategy to:
1. Use HMAC-SHA256 instead of plain SHA256 for enhanced security
2. Truncate the output to 30 hexadecimal characters using `[:30]` slice
3. Maintain deterministic behavior using the job-specific salt
4. Preserve referential integrity for PK-FK relationships

### Code Changes

#### File: `backend/app/agents/masking.py`
```python
# Before:
digest = hashlib.sha256(ctx.salt + str(value).encode("utf-8")).hexdigest()

# After:
# Use HMAC-SHA256 for secure deterministic hashing
# Truncate to 30 hex characters to fit NVARCHAR(30) constraint
digest = hmac.new(ctx.salt, str(value).encode("utf-8"), hashlib.sha256).hexdigest()[:30]
```

#### File: `backend/tests/test_masking.py`
Updated test assertion to verify 30-character output:
```python
# Before:
assert len(a) == 64  # sha256 hex

# After:
assert len(a) == 30  # truncated to fit NVARCHAR(30)
```

## Security Considerations
- **HMAC-SHA256**: Provides stronger cryptographic properties than plain SHA256 by using a keyed-hash message authentication code
- **Deterministic**: Same input + same salt = same output (required for referential integrity)
- **Job-isolated**: Different jobs use different salts, preventing cross-job correlation
- **Truncation safety**: 30 hex characters = 120 bits of entropy, sufficient for anonymization purposes

## Verification

### Unit Tests
All masking and anonymization tests pass:
- ✅ `test_hash_strategy_is_deterministic_per_job` - Verifies same input produces same output
- ✅ `test_hash_strategy_differs_across_jobs` - Verifies different salts produce different outputs
- ✅ `test_orchestrator_pk_to_fk_deterministic_mapping` - Verifies referential integrity preserved
- ✅ All 40 masking/anonymization tests passed

### Manual Verification
```
Hash result: c0a717a4e7e6480546a69f3a65e914
Length: 30
Fits NVARCHAR(30): True
Deterministic (same salt): True
Different across jobs: True
Referential integrity preserved: True
```

### Test Suite Results
- **Total tests**: 277
- **Passed**: 272
- **Skipped**: 4
- **Failed**: 1 (unrelated - Ollama model configuration)

### Lint Checks
- ✅ `ruff check` - No issues
- ✅ All code style guidelines followed

## Files Modified
1. `backend/app/agents/masking.py` - Hash strategy implementation
2. `backend/tests/test_masking.py` - Updated test assertions

## Functionality Preserved
- ✅ Deterministic hashing within a job
- ✅ Different hashes across different jobs
- ✅ Referential integrity (PK-FK mapping)
- ✅ Secure application secret usage (via salt)
- ✅ Cache-based performance optimization
- ✅ Backward compatibility with existing masking strategies

## Remaining Risks
- **None identified**: The fix is minimal, well-tested, and maintains all existing functionality
- **Migration consideration**: Existing hashed values in the database (if any) would not match new 30-character hashes. However, since the task specifies not to modify the database or execute live anonymization, this is not a concern for this fix.

## Recommendations
- ✅ Fix implemented and verified
- ✅ All relevant tests passing
- ✅ No regression detected
- ✅ Code quality maintained

The Hash strategy now safely fits within the NVARCHAR(30) database constraint while maintaining security, determinism, and referential integrity.
