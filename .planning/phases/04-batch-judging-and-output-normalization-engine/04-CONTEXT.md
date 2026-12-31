# Phase 4 Context: Batch Judging & Output Normalization Engine

**Phase Goal:** Deliver the `POST /v1/judge` batch execution pipeline that compiles once, evaluates tests in isolated processes, applies output normalization, and returns aggregate verdicts.

## Input Documents
- [PROJECT.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/PROJECT.md)
- [REQUIREMENTS.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/REQUIREMENTS.md)
- [ROADMAP.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/ROADMAP.md)
- [SPECIFICATION.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/SPECIFICATION.md)
- [THREAT_MODEL.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/THREAT_MODEL.md)

## Decisions
- **D-01 (Single Compilation Reuse):** C++ and Java submissions compile once in the ephemeral workspace before evaluating test cases. Reusing the compiled binary eliminates redundant compilations and guarantees compilation error detection upfront.
- **D-02 (Per-Test Fresh Process Isolation):** Each test case executes in a brand new, isolated sandbox container with zero state inheritance from preceding test cases.
- **D-03 (Canonical Normalization):**
  - Converts CRLF/CR to LF.
  - Strips trailing line whitespace (`line.trimEnd()`).
  - Trims leading and trailing empty lines (`str.trim()`).
  - Preserves intra-line spaces and token separations.
- **D-04 (Configurable Early Stopping):**
  - By default, judging halts on the first non-accepted test case (`stopOnFirstFailure: true`).
  - If requested (`stopOnFirstFailure: false`), executes all test cases to provide full diagnostic telemetry.
- **D-05 (Legacy Route Adapter):**
  - Update `Judge/src/routes/judgeRouter.js` to bridge legacy `{ language, code, input, expectedOutput }` requests to the new batch judging pipeline, maintaining seamless backward compatibility.

## Scope Fences
- Phase 4 delivers the batch judging engine inside `Judge/` and connects it to `/v1/judge` and legacy `/judge`.
- Modifying the LeetCode backend (`BackEnd/src/utils/judgeClient.js`, `problemControll.js`, `userSubmission.js`) is deferred to Phase 5.
