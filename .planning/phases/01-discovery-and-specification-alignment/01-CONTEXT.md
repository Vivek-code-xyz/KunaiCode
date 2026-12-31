# Phase 1 Context: Discovery & Specification Alignment

**Phase Goal:** Audit the legacy judge implementation, map backend integration points, and formalize the `/v1` API schemas and security threat boundaries.

## Input Documents
- [JUDGE_SERVICE_AGENT_INSTRUCTIONS.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/JUDGE_SERVICE_AGENT_INSTRUCTIONS.md)
- [RESEARCH.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/RESEARCH.md)
- [PROJECT.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/PROJECT.md)
- [REQUIREMENTS.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/REQUIREMENTS.md)

## Decisions
- **D-01 (API Boundary):** The Judge service will be a standalone Node.js service exposing `/health`, `/v1/execute`, and `/v1/judge`.
- **D-02 (Authentication):** Server-to-server HTTP Bearer token matching `JUDGE_API_KEY`.
- **D-03 (Batch First):** `/v1/judge` is batch-native, accepting an array of test cases and stopping on first failure by default.
- **D-04 (Zero Host Exec):** All compilation and execution must be performed within unprivileged container sandboxes.
- **D-05 (Output Comparison):** Canonical normalizer strips CRLF to LF, trims right-side whitespace of each line, trims trailing empty lines, and preserves interior spaces.

## Scope Fences
- Only planning and specification artifacts in Phase 1; no code modifications to `Judge/` or `BackEnd/` until Phase 2/3.
- All interface definitions and threat models must be committed in docs before implementation starts.
