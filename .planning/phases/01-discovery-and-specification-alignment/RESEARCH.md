# Phase 1: Research & Discovery - Architecture and Legacy Audit

**Phase:** 01-discovery-and-specification-alignment  
**Date:** 2026-10-14  
**Status:** Completed  

---

## 1. Executive Summary

The objective of Phase 1 is to conduct a forensic audit of the existing code judging mechanism in the LeetCode clone, examine how the backend interacts with the judge, analyze Judge0 sandboxing best practices, and formalize the API contracts and security invariants for the independent judge service.

---

## 2. Forensic Audit of Legacy Judge Implementation

### 2.1 File: `Judge/src/services/Piston.js`
- **Host Execution Vulnerability (Critical):** Lines 13–19 and 21–85 define `runLocal`, which uses Node.js `child_process.exec` and `child_process.spawn` to directly compile and execute submitted user code on the host operating system:
  ```javascript
  compileCmd = `g++ -std=c++17 "${sourceFile}" -o "${exeFile}"`;
  const { error, stderr } = await runCmd(compileCmd);
  const proc = spawn(runCommand[0], runCommand.slice(1), { cwd: tmpDir });
  ```
- **Command Injection Risk:** User input and temporary paths are interpolated into shell strings without escaping.
- **Resource Starvation (DoS):**
  - No CPU quotas or process limits (`pids-limit`). A fork bomb (`while(true) fork();`) will crash the host OS.
  - No memory limits. Memory allocations are unconstrained.
  - No network isolation. Untrusted code can access localhost (including MongoDB on 27017, Redis on 6379, or backend services on 5000) or external servers.
  - No capability dropping (`CAP_SYS_ADMIN`, `CAP_NET_RAW` retained).
  - Wall-clock timeouts are not enforced reliably on child process trees.

### 2.2 File: `Judge/src/controllers/judgeController.js` & `judgeRouter.js`
- **Zero Authentication:** Endpoints `/judge` and `/execute` have no API key verification, allowing unauthenticated callers to submit arbitrary code to run on the server.
- **Single Test Case Only:** The `/judge` endpoint accepts `{ language, code, input, expectedOutput }` (a single test case) rather than a batch of test cases.

### 2.3 Backend Integration: `BackEnd/src/utils/judgeClient.js`
- Uses `axios.post(`${JUDGE_URL}/judge`, { language, code: completeCode, input, expectedOutput })` with hardcoded 30-second timeout.
- In `userSubmission.js` and `problemControll.js`, the backend loops over `hiddenTestCases` one by one, executing a fresh HTTP request per test case. For compiled languages (C++, Java), this would recompile the identical code repeatedly for every test case.

---

## 3. Sandboxing & Judge0 Architectural Patterns

From `JUDGE_SERVICE_AGENT_INSTRUCTIONS.md` and industry reference implementations:
1. **Never Execute on Host:** User code must run exclusively within a container sandbox.
2. **Ephemeral Containers vs. Reusable Runners:**
   - For a small-to-medium deployment, ephemeral Docker containers spawned via Docker CLI / Engine API with `--rm` provide strong isolation and clean filesystem state.
   - Container configuration flags:
     - `--network none`: Complete network isolation.
     - `--memory 256m --memory-swap 256m`: Hard memory limit with disabled swap extension.
     - `--cpus 1.0`: Strict CPU quota.
     - `--pids-limit 64`: Prevents fork bombs.
     - `--cap-drop ALL`: Removes all Linux capabilities.
     - `--security-opt no-new-privileges:true`: Prevents privilege escalation.
     - Non-root user: `judgeuser` (UID 10001).
3. **Compilation vs. Execution Separation:**
   - **Compile Step:** Run once for compiled languages (C++, Java). Store the compiled binary in an isolated workspace.
   - **Run Step:** For each test case, launch a clean container process mounting only the compiled binary / script and pipe stdin via stream.
4. **Output Normalization:**
   - Strip carriage returns (`\r\n` -> `\n`).
   - Trim trailing whitespaces on each line.
   - Trim trailing empty lines.
   - Preserve internal formatting and spacing.

---

## 4. API Schema Decisions

### 4.1 `GET /health`
- Response: `{ status: "ok", uptime: number, version: string }`.
- No sensitive system metrics or environment variables exposed.

### 4.2 `POST /v1/execute`
- Request: `{ language: string, code: string, stdin?: string, timeoutMs?: number }`.
- Response: `{ status: "SUCCESS" | "RUNTIME_ERROR" | "TIME_LIMIT_EXCEEDED" | "OUTPUT_LIMIT_EXCEEDED" | "SYSTEM_ERROR", stdout: string, stderr: string, exitCode: number, executionTimeMs: number }`.

### 4.3 `POST /v1/judge`
- Request:
  ```json
  {
    "language": "cpp" | "java" | "python" | "javascript",
    "code": "string",
    "testCases": [
      { "input": "string", "expectedOutput": "string" }
    ],
    "options": {
      "stopOnFirstFailure": true,
      "timeLimitMs": 2000,
      "memoryLimitMb": 256
    }
  }
  ```
- Response:
  ```json
  {
    "status": "Accepted" | "Wrong Answer" | "Compile Error" | "Runtime Error" | "Time Limit Exceeded" | "Memory Limit Exceeded" | "Output Limit Exceeded" | "System Error",
    "language": "cpp",
    "compileOutput": "",
    "summary": {
      "passed": 2,
      "total": 2,
      "executionTimeMs": 45
    },
    "testCases": [
      { "index": 0, "status": "Accepted", "executionTimeMs": 20 },
      { "index": 1, "status": "Accepted", "executionTimeMs": 25 }
    ]
  }
  ```

---

## 5. Threat Model Invariants

1. **Untrusted Code is Hostile by Default:** Every submission is assumed to contain malicious payload (reverse shell, memory exhaustion, filesystem discovery, fork bomb, network beaconing).
2. **API Host Isolation:** The API service node acts as an orchestrator only. It must NEVER run compiler toolchains or interpret code directly.
3. **Sandbox Escape Prevention:** No Docker socket mounting (`/var/run/docker.sock`), no privileged containers (`--privileged=false`), no mounting of host root or application directories.
4. **Secret Isolation:** `JUDGE_API_KEY` exists strictly in the API orchestrator environment, never passed as environment variables to the sandbox container.
