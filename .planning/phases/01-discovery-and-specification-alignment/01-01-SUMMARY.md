---
phase: 01-discovery-and-specification-alignment
plan: 01
status: complete
date: 2026-10-14
files_created:
  - .planning/phases/01-discovery-and-specification-alignment/AUDIT.md
  - .planning/phases/01-discovery-and-specification-alignment/SPECIFICATION.md
  - .planning/phases/01-discovery-and-specification-alignment/THREAT_MODEL.md
requirements_covered:
  - SEC-01
  - API-01
  - API-04
---

# Plan 01-01 Summary: Discovery & Specification Alignment

## 1. Overview

Phase 1 Plan 01 executed successfully. We performed a forensic audit of the legacy code-judging implementation, established the complete OpenAPI 3.0 / schema contracts for `/health`, `/v1/execute`, and `/v1/judge`, and formalized the security threat model with container isolation boundaries.

---

## 2. Deliverables Produced

### 2.1 [AUDIT.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/AUDIT.md)
- Line-by-line vulnerability analysis of `Judge/src/services/Piston.js`, identifying critical remote code execution on the host (`exec`, `spawn`).
- Detailed audit of `Judge/src/controllers/judgeController.js` proving total absence of authentication and request validation.
- Consumption pattern analysis of `BackEnd/src/utils/judgeClient.js`, `userSubmission.js`, and `problemControll.js`, highlighting the performance penalty of single-case sequential HTTP roundtrips.
- Migration blueprint preserving all frontend display expectations while switching backend to batch judging.

### 2.2 [SPECIFICATION.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/SPECIFICATION.md)
- Complete OpenAPI 3.0 YAML definition for `/health`, `/v1/execute`, and `/v1/judge`.
- Full TypeScript interfaces for request/response payloads, error structures, and verdict enums.
- Language allowlist definition: `cpp`, `java`, `python`, `javascript`.
- Canonical output normalization algorithm and 6-case test matrix (CRLF stripping, trailing whitespace trim, semantic space preservation).

### 2.3 [THREAT_MODEL.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/THREAT_MODEL.md)
- Trust boundary specification: Untrusted Browser -> Trusted LeetCode Backend -> Private Judge API -> Trusted Worker -> Isolated Sandbox Container.
- Threat catalog cataloging 7 major attack vectors (Host RCE, Container Escape, Network Egress, DoS, Disk Bomb, Hidden Test Leakage, Auth Bypass).
- Mandatory sandbox defense parameters: `--network none`, `--cap-drop=ALL`, `--security-opt no-new-privileges`, UID 10001, CPU/RAM/PID/timeout caps.
- Authentication specifications: timing-safe SHA-256 Bearer token comparison and zero secret leakage.

---

## 3. Requirements Traceability

- **SEC-01**: Documented host execution risks in `AUDIT.md` and established strict zero-host-execution policy in `THREAT_MODEL.md`.
- **API-01**: Defined liveness schema in `SPECIFICATION.md` without secret exposure.
- **API-04**: Defined schema validation contracts in `SPECIFICATION.md` for language allowlist, code limits, and timeout boundaries.

---

## 4. Verification Check

- [x] `AUDIT.md` exists and covers all 6 key files.
- [x] `SPECIFICATION.md` contains valid OpenAPI 3.0 and TypeScript definitions.
- [x] `THREAT_MODEL.md` defines container boundaries and security mitigations.
- [x] All Phase 1 must-haves verified.
