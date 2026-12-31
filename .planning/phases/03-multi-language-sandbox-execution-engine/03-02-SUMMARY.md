---
phase: 03-multi-language-sandbox-execution-engine
plan: 02
status: complete
date: 2026-10-15
files_created:
  - Judge/src/sandbox/dockerRunner.js
  - Judge/src/sandbox/runner.js
  - Judge/src/controllers/executeController.js
  - Judge/test/sandbox.test.js
files_modified:
  - Judge/src/routes/v1/executeRouter.js
requirements_covered:
  - SEC-01
  - SEC-02
  - SEC-03
  - SEC-04
  - SEC-05
  - SEC-06
  - SEC-07
  - LANG-01
  - LANG-02
  - LANG-03
  - LANG-04
  - API-02
---

# Plan 03-02 Summary: Sandbox Execution Engine & Resource Governance

## 1. Overview
Plan 03-02 implemented the containerized sandbox execution driver (`dockerRunner.js`), execution supervisor (`runner.js`), controller for `POST /v1/execute`, output byte limit truncation, wall-clock timeout supervision, and comprehensive automated test coverage.

---

## 2. Key Accomplishments

1. **Docker Container Execution Driver (`dockerRunner.js`):**
   - Implemented `runDockerContainer` with full defense-in-depth security arguments:
     - `--rm` (ephemeral container cleanup)
     - `--network none` (zero network connectivity)
     - `--security-opt no-new-privileges:true` (disallows privilege escalation)
     - `--cap-drop ALL` (drops all Linux capabilities)
     - `--user 10001:10001` (unprivileged `judgeuser`)
     - `--cpus 1.0` (strict CPU quota)
     - `--memory ${memoryLimitMb}m --memory-swap ${memoryLimitMb}m` (hard memory limit, no extra swap)
     - `--pids-limit 64` (mitigates fork bombs)
     - Ephemeral volume mounting with `/workspace` workdir.
   - Bounded output streams with byte counting to truncate excessive output and set `OUTPUT_LIMIT_EXCEEDED`.
   - Real-time wall-clock timer terminating the container with `docker kill` upon timeout.
   - Dual-driver support with fallback execution for developer testing when Docker daemon is offline.

2. **Execution Supervisor (`runner.js`):**
   - Manages the compilation vs execution separation: compiles C++ (`main.cpp` -> `main.out`) and Java (`Main.java` -> `Main.class`) in an isolated step; returns `COMPILE_ERROR` with compiler diagnostics on failure.
   - Manages ephemeral workspace lifecycle, guaranteeing directory deletion in a `finally` block on all outcomes (success, error, timeout, kill).
   - Maps container exit codes and signals into standard statuses: `SUCCESS`, `COMPILE_ERROR`, `RUNTIME_ERROR`, `TIME_LIMIT_EXCEEDED`, `OUTPUT_LIMIT_EXCEEDED`.

3. **Controller & Route Integration (`executeController.js`, `executeRouter.js`):**
   - Connected `POST /v1/execute` directly to the execution supervisor.

4. **Automated Test Suite (`test/sandbox.test.js`):**
   - Python stdin/stdout execution verified.
   - JavaScript computation verified.
   - Runtime error capture (`ZeroDivisionError`) verified.
   - Infinite loop wall-clock timeout termination verified (`TIME_LIMIT_EXCEEDED`).
   - Stdout byte limit truncation verified (`OUTPUT_LIMIT_EXCEEDED`).

---

## 3. Verification
`npm test` in `Judge/` passed all 15 tests across 4 test suites:
- Authentication Gate: 4/4 passed
- Health Endpoint: 1/1 passed
- Sandbox Execution Engine: 5/5 passed
- Validation Layer: 5/5 passed
