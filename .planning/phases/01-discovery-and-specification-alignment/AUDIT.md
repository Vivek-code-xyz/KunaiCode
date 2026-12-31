# Phase 1 Forensic Audit Report: Legacy Judge & Backend Integration

**Document Version:** 1.0.0  
**Phase:** 01-discovery-and-specification-alignment  
**Date:** 2026-10-14  
**Author:** GSD Execution Engine  

---

## 1. Scope & Objective

This report details a complete forensic audit of the legacy code-judging prototype currently residing in `Judge/` and the consumption patterns in `BackEnd/`. The objective is to identify all security flaws, protocol mismatches, performance bottlenecks, and migration requirements before building the independent, hardened Judge0-style service.

---

## 2. Forensic Codebase Audit

### 2.1 Host Execution Vulnerability: `Judge/src/services/Piston.js`

In `Judge/src/services/Piston.js`, the execution model uses a local runner fallback (`USE_LOCAL = true`):

```javascript
// Lines 9-19: Unsafe host exec
const USE_LOCAL = true;

function runCmd(cmd, options = {}) {
    return new Promise((resolve, reject) => {
        exec(cmd, options, (error, stdout, stderr) => {
            resolve({ error, stdout, stderr });
        });
    });
}
```

#### Vulnerabilities Identified:
1. **Remote Code Execution (RCE) on the Host (Critical):**
   - In lines 33, 39, 45, 50, compilation commands and execution commands are executed directly in the host OS:
     - C++: `g++ -std=c++17 "${sourceFile}" -o "${exeFile}"`
     - Java: `javac "${sourceFile}"` -> `java -cp ${tmpDir} Main`
     - Python: `python ${sourceFile}`
     - JavaScript: `node ${sourceFile}`
   - An attacker submitting `#include <stdlib.h>\nint main(){ system("rm -rf /"); }` or `import os; os.system("cat /etc/passwd")` executes directly with the permissions of the Node.js API host process.
2. **Command Injection via Paths / Arguments:**
   - Temporary paths are concatenated directly into the shell string without sanitization.
3. **No Process / Thread Limits (Fork Bomb Risk):**
   - Untrusted programs can spawn arbitrary processes (`while(1) fork()`), crashing the host node.
4. **No Memory Enclosures (OOM Crash Risk):**
   - A program allocating gigabytes of RAM causes the host operating system to trigger the OOM killer, killing the API server.
5. **No Network Sandboxing:**
   - Submitted code has full network access to `localhost:27017` (MongoDB), `localhost:6379` (Redis), internal microservices, and external internet targets.
6. **No Linux Capability Dropping:**
   - All default process capabilities of the host user are preserved.
7. **Incomplete Timeout Handling:**
   - `proc.on("close", ...)` does not enforce hard wall-clock timeouts or SIGKILL process tree termination.

---

### 2.2 Ingress Security: `Judge/src/controllers/judgeController.js` & `Judge/src/routes/judgeRouter.js`

```javascript
// Judge/src/routes/judgeRouter.js
router.post('/judge', judge);
router.post('/execute', execute);
```

#### Vulnerabilities Identified:
1. **Zero Authentication & Authorization (Critical):**
   - No API keys, JWTs, or HMAC tokens are checked. Anyone with network access to port `5055` can execute arbitrary code on the server.
2. **Missing Input Validation & Size Clamping:**
   - No constraints on code size (`MAX_SOURCE_BYTES`), stdin size (`MAX_STDIN_BYTES`), or execution limits.
3. **Information Disclosure in Errors:**
   - Internal error messages (`e.message`) are returned verbatim in HTTP 500 responses (`res.status(500).json({ status: "System Error", message: e.message })`), leaking internal file paths and system details.

---

### 2.3 Output Processing: `Judge/src/services/normalise.js` & `Judge/src/services/judge.js`

```javascript
// Judge/src/services/normalise.js
export function normalize(str) {
    if (typeof str !== 'string') return '';
    return str
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .split('\n')
        .map(line => line.trimEnd())
        .join('\n')
        .trim();
}
```

#### Observations:
- Normalization logic handles `\r\n` to `\n` and trims line endings, which is correct and compatible with LeetCode conventions.
- However, `judge.js` treats any non-zero exit code as a generic `Runtime Error` and checks `SIGKILL` for `Time Limit Exceeded`. Because execution happens directly on the host, timeouts cannot reliably distinguish SIGKILL from OS signals or killed processes.

---

### 2.4 Backend Client & Consumption Audit: `BackEnd/`

#### File: `BackEnd/src/utils/judgeClient.js`
- Connects to `http://localhost:5055/judge`.
- Hardcoded 30,000ms timeout with axios.
- Sends payload: `{ language, code: completeCode, input, expectedOutput }` (one test case at a time).
- No `Authorization` header is attached.

#### File: `BackEnd/src/Controllers/userSubmission.js`
- **Submission Loop (`submitCode` lines 33–55):**
  ```javascript
  for (const testCase of problem.hiddenTestCases) {
      const result = await judgeSubmission({
          language,
          completeCode: code,
          input: testCase.input,
          expectedOutput: testCase.output,
      });
      if (result.status !== "Accepted") {
          finalStatus = (result.status === "Wrong Answer") ? "wrong" : "error";
          errorMessage = result.error || result.status;
          verdictType = result.status;
          break;
      }
      passedCount++;
  }
  ```
- **Performance Impact:**
  - If a problem has 50 test cases, 50 separate HTTP requests are made.
  - For C++ and Java, the same program would be compiled 50 consecutive times on the host!
- **Run Code Loop (`runCode` lines 116–143):**
  - Loops over `problem.visibleTestCases` with sequential HTTP requests.
  - Formats results into `testCaseResults` array (`{ input, expectedOutput, actualOutput, status }`).

#### File: `BackEnd/src/Controllers/problemControll.js`
- In `createProblem` (lines 21–37) and `updateProblem`:
  - Iterates over each language in `referenceCode` and each test case in `[...visibleTestCases, ...hiddenTestCases]`, making sequential HTTP requests to verify the reference solution.

---

## 3. Data Contract Gap Analysis

| Parameter / Field | Legacy Implementation | New `/v1` Target Contract | Migration Action |
| :--- | :--- | :--- | :--- |
| **Auth Header** | None | `Authorization: Bearer <JUDGE_API_KEY>` | Add auth middleware to Judge; add header in backend `judgeClient.js`. |
| **Endpoint (Batch)** | `/judge` (single case) | `/v1/judge` (array of test cases) | Refactor backend to submit full `testCases` array. |
| **Endpoint (Execute)**| `/execute` | `/v1/execute` | Version routes under `/v1/`. |
| **Payload Structure** | `{ language, code, input, expectedOutput }` | `{ language, code, testCases: [{ input, expectedOutput }] }` | Update `judgeClient.js` payload builder. |
| **Response (Verdict)**| `{ status: "Accepted", cpu_time, memory, output }` | `{ status: "Accepted", summary: { passed, total, executionTimeMs }, testCases: [...] }` | Map new summary & test breakdown to submission model. |

---

## 4. Migration Roadmap

1. **Step 1 (Judge Service Core):** Build the independent service with versioned routes (`/health`, `/v1/execute`, `/v1/judge`) and Bearer token verification.
2. **Step 2 (Sandboxing):** Encapsulate all compilation and execution within isolated Docker containers using strict resource flags (`--network none`, `--memory`, `--cpus`, `--pids-limit`, non-root user).
3. **Step 3 (Batch Judging):** Compile once in an ephemeral volume, run all test cases against the compiled binary in parallel or sequential clean containers, stop on first failure, and normalize outputs.
4. **Step 4 (Backend Client):** Update `judgeClient.js` to support `judgeBatch` with `JUDGE_API_KEY` environment variable.
5. **Step 5 (Backend Controllers):** Replace sequential loops in `userSubmission.js` and `problemControll.js` with a single batch judging call, while preserving exact frontend response schemas (`globalError`, `testCases`, `testsPassed`, `totalTests`).

---

## 5. Audit Conclusion

The current prototype's host execution model poses an immediate critical security risk. Refactoring to an isolated sandbox engine with batch judging will eliminate the security vulnerabilities, prevent DoS attacks, reduce network overhead by up to 98% during submissions, and enable multi-language reliability.
