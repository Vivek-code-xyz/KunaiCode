---
phase: 02-core-service-architecture-and-authentication
plan: 01
status: complete
date: 2026-10-14
files_created:
  - Judge/src/config/index.js
  - Judge/src/middleware/correlationId.js
  - Judge/src/middleware/logger.js
  - Judge/src/app.js
  - Judge/.env.example
files_modified:
  - Judge/package.json
  - Judge/src/index.js
requirements_covered:
  - AUTH-02
---

# Plan 02-01 Summary: Core Service Architecture Scaffolding

## 1. Overview
Plan 02-01 decoupled the Judge service application architecture into an Express application factory (`app.js`), startup environment validator (`config/index.js`), request correlation ID tracker (`correlationId.js`), safe structured logger (`logger.js`), and documented environment template (`.env.example`).

---

## 2. Key Accomplishments

1. **Startup Validation & Fail-Fast Protection (`AUTH-02`):**
   - Implemented `validateConfig()` in `Judge/src/config/index.js`.
   - In production mode, halts startup with an explicit fatal error if `JUDGE_API_KEY` is missing or shorter than 32 characters.
   - Enforces configurable limits: code byte size (64KB), stdin (64KB), execution time (5,000ms–10,000ms), and memory (256MB–512MB).

2. **Correlation ID & Non-Leaking Request Logging:**
   - `Judge/src/middleware/correlationId.js` generates a UUID v4 or forwards `x-request-id`.
   - `Judge/src/middleware/logger.js` records request duration and status code while strictly excluding authorization headers and body payloads to prevent secret or code leakage in logs.

3. **Decoupled Express App Factory:**
   - Created `createApp()` in `Judge/src/app.js` to enable in-memory integration testing without port binding.
   - Configured `Judge/src/index.js` as the thin server bootstrapper.

---

## 3. Verification
- Config validation verified via direct Node invocation.
- Production error handling tested and confirmed to block boot on missing key.
- Development fallback warning confirmed.
