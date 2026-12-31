---
phase: 04-batch-judging-and-output-normalization-engine
plan: 01
status: complete
date: 2026-10-15
files_created:
  - Judge/src/sandbox/batchJudge.js
  - Judge/test/normalise.test.js
files_modified:
  - Judge/src/services/normalise.js
requirements_covered:
  - BATCH-01
  - BATCH-02
  - BATCH-05
---

# Plan 04-01 Summary: Output Normalization & Batch Judging Orchestrator

## 1. Overview
Plan 04-01 implemented the canonical output normalization engine, verified it against all 6 test matrix criteria from `SPECIFICATION.md`, and built the batch judging orchestrator (`batchJudge.js`) supporting single compilation reuse, per-test process isolation, and early stopping.

---

## 2. Key Accomplishments

1. **Canonical Output Normalizer (`src/services/normalise.js`):**
   - Normalizes CRLF and CR line terminators to Unix LF.
   - Trims trailing whitespace from each line (`line.trimEnd()`).
   - Trims leading and trailing empty lines (`str.trim()`).
   - Strictly preserves interior token formatting and intra-line spacing.
   - Provides `compareOutput(actual, expected)`.

2. **Automated Normalization Test Suite (`test/normalise.test.js`):**
   - Verified 7 test cases covering NORM-01 through NORM-06 (Windows CRLF, trailing spaces, outer blank lines, intra-line whitespace preservation, empty output, multiline comparisons).
   - All 7 tests passed.

3. **Batch Judging Orchestrator (`src/sandbox/batchJudge.js`):**
   - Single compilation per batch for compiled languages (C++, Java).
   - Runs each test case in a clean ephemeral sandbox process.
   - Compares output with canonical normalizer.
   - Enforces configurable early stopping on the first non-accepted test case.
   - Guarantees deterministic ephemeral workspace cleanup in a `finally` block.

---

## 3. Verification
- `node --test test/normalise.test.js` passed 7/7 tests.
- Standalone execution of `judgeBatch` verified compilation, multi-test execution, and result aggregation.
