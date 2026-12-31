# Security Threat Model: Independent Judge Service

**Document Version:** 1.0.0  
**Phase:** 01-discovery-and-specification-alignment  
**Date:** 2026-10-14  
**Classification:** Internal Architectural Defense Invariant  

---

## 1. System Overview & Trust Boundaries

The Independent Judge Service executes untrusted, potentially adversarial user-submitted code. Security is achieved not by attempting to parse or sanitize user code, but by isolating execution within an unprivileged sandbox container where capabilities and resources are strictly bounded.

### 1.1 Architecture & Trust Boundary Diagram

```text
+-------------------------------------------------------------+
| UNTRUSTED ZONE                                              |
|                                                             |
|   +-----------------------+                                 |
|   |   LeetCode Browser    |                                 |
|   +-----------+-----------+                                 |
+---------------|---------------------------------------------+
                | HTTP / Cookies (Public Internet)
                v
+-------------------------------------------------------------+
| TRUSTED PLATFORM ZONE                                       |
|                                                             |
|   +-----------------------+                                 |
|   |   LeetCode Backend    | (Authenticates User, Checks DB) |
|   +-----------+-----------+                                 |
+---------------|---------------------------------------------+
                | HTTPS + Bearer JUDGE_API_KEY (Private VPC / Local Network)
                v
+-------------------------------------------------------------+
| PRIVATE JUDGE SERVICE ZONE                                 |
|                                                             |
|   +-----------------------+                                 |
|   |   Judge API Gateway   | (Validates Auth, Clamps Limits) |
|   +-----------+-----------+                                 |
|               |                                             |
|               v                                             |
|   +-----------------------+                                 |
|   |  Judge Worker Engine  | (Manages Container Lifecycle)   |
|   +-----------+-----------+                                 |
+---------------|---------------------------------------------+
                | Docker Engine API / CLI Spawn
                v
+-------------------------------------------------------------+
| HOSTILE SANDBOX ZONE (Zero Privileges, Ephemeral)           |
|                                                             |
|   +-----------------------------------------------------+   |
|   | Isolated Container: judge-sandbox                   |   |
|   | - Non-root user (UID 10001, judgeuser)              |   |
|   | - Capabilities: DROPPED ALL                         |   |
|   | - Network: NONE (--network none)                    |   |
|   | - PID Limit: 64 (--pids-limit 64)                   |   |
|   | - Memory Limit: 256MB (--memory 256m)               |   |
|   | - CPU Quota: 1.0 (--cpus 1.0)                       |   |
|   | - Filesystem: Read-only root + Bounded /tmp tmpfs   |   |
|   | - Process: Compiles / Runs User Submission          |   |
|   +-----------------------------------------------------+   |
+-------------------------------------------------------------+
```

---

## 2. Threat Catalog & Attack Surface

| Threat ID | Threat Category | Threat Description | Attack Vector / Scenario | Impact |
| :--- | :--- | :--- | :--- | :--- |
| **THREAT-01** | **Host Remote Code Execution** | Attacker attempts to break out of runtime to execute shell commands directly on the host API server. | System calls like `system("rm -rf /")`, shell injection via source filename, or executing commands through Node.js host processes. | **Catastrophic:** Host compromise, data loss, access to server credentials. |
| **THREAT-02** | **Container Escape** | Attacker exploits kernel vulnerabilities or Docker misconfigurations to break out of the container to the host kernel. | Exploiting mounted Docker sockets (`/var/run/docker.sock`), running `--privileged`, using `CAP_SYS_ADMIN` or namespace vulnerabilities. | **Catastrophic:** Full root access to host node. |
| **THREAT-03** | **Network Snooping / Egress** | Adversary opens sockets to query local cloud metadata endpoints (`169.254.169.254`), databases, or launch external DDoS attacks. | Submitting code that uses `socket`, `fetch`, or `curl` to reach internal network hosts (e.g. MongoDB on 27017 or Redis on 6379). | **Critical:** Data exfiltration, cloud credential theft, SSRF. |
| **THREAT-04** | **Resource Starvation (DoS)** | Attacker submits fork bombs, memory allocators, or infinite loops to hang the server. | `while(1) fork();`, allocating `malloc(10GB)`, or spinning CPU in tight loops. | **High:** Denial of service for all users, API crash, VM freeze. |
| **THREAT-05** | **Disk Filling / Bomb** | Attacker writes gigabytes of data to stdout, stderr, or local disk files. | `while(1) printf("AAAA");` or creating multi-gigabyte temporary files in `/tmp`. | **High:** Disk exhaustion, host filesystem corruption. |
| **THREAT-06** | **Information Disclosure (Hidden Tests)** | Attacker crafts code to dump memory or inspect environment to read other test cases. | Reading environment variables, inspecting file system across sequential test cases. | **Medium:** Cheating, leaking hidden test cases. |
| **THREAT-07** | **Authentication Bypass / Ingress Spoofing** | Attacker sends requests directly to the Judge service, bypassing the LeetCode backend. | Direct HTTP calls to port 5055 without credentials or with forged tokens. | **High:** Unmetered compute consumption, bypassing problem paywalls/rules. |

---

## 3. Defense-in-Depth Mitigations

### 3.1 Host Execution Defense (Mitigating THREAT-01 & THREAT-02)
- **Zero Host Invocation:** The API server and worker daemon NEVER call compiler binaries (`g++`, `javac`, `python`, `node`) directly on the host machine.
- **No Docker Socket in Sandbox:** The container sandbox NEVER receives `/var/run/docker.sock` or any Docker daemon credentials.
- **Unprivileged Execution:** Containers are run with `--security-opt no-new-privileges:true` and `--privileged=false`.
- **Capability Dropping:** All Linux capabilities are dropped:
  ```bash
  --cap-drop=ALL
  ```
- **Non-Root User:** User code executes under an unprivileged user `judgeuser` (`UID: 10001`, `GID: 10001`).

### 3.2 Network Isolation (Mitigating THREAT-03)
- Containers are launched with:
  ```bash
  --network none
  ```
- Any socket open call (`socket(AF_INET, ...)`, `connect()`, DNS resolution) immediately fails with `ENETUNREACH`. Outbound network access, cloud metadata endpoints, and internal databases are completely unreachable.

### 3.3 Resource Governance (Mitigating THREAT-04 & THREAT-05)
- **CPU Quota:** Enforced via `--cpus="1.0"` (or configurable ceiling).
- **Memory Limit:** Enforced via `--memory="256m" --memory-swap="256m"`. Swap extension is explicitly blocked to prevent swapping onto host disk.
- **PID Limit:** Enforced via `--pids-limit=64`. Fork bombs are halted when the PID cap is reached, returning a runtime error.
- **Wall-Clock Timeout:** Enforced by the Worker orchestrator with a strict timer. If a submission exceeds `timeLimitMs + 1000ms`, the orchestrator issues a `docker kill` killing the entire container instance.
- **Output Byte Limit:** Stdout and stderr streams are piped through bounded byte-counting streams. If output exceeds `MAX_STDOUT_BYTES` (default 64 KB), the stream is truncated and the verdict is set to `Output Limit Exceeded`.
- **Bounded Ephemeral Storage:** The container workspace is mounted on an ephemeral tmpfs or isolated directory capped at 64MB and purged immediately upon completion.

### 3.4 Process & State Isolation (Mitigating THREAT-06)
- **Fresh Process per Test Case:** For batch judging, while the compiled binary is preserved in an isolated ephemeral workspace, each test case executes in a brand new, clean container process. No memory state, global variables, static variables, or file system modifications carry over between test cases.
- **Hidden Test Data Protection:** The Judge API accepts test cases only from the trusted LeetCode backend. Hidden test cases are never returned to the frontend.

### 3.5 Authentication & Secret Management (Mitigating THREAT-07)
- **Bearer Token Verification:** All endpoints except `/health` require `Authorization: Bearer <JUDGE_API_KEY>`.
- **Timing-Safe Comparison:** API key comparison uses `crypto.timingSafeEqual` over SHA-256 hashes of the provided and configured keys to prevent timing side-channel attacks:
  ```javascript
  const providedHash = crypto.createHash('sha256').update(providedKey).digest();
  const expectedHash = crypto.createHash('sha256').update(process.env.JUDGE_API_KEY).digest();
  if (!crypto.timingSafeEqual(providedHash, expectedHash)) {
      return res.status(401).json({ status: "Unauthorized", error: "Invalid API key" });
  }
  ```
- **Zero Leakage:** `JUDGE_API_KEY` is validated at startup. If missing or fewer than 32 characters in production, the service crashes immediately. The key is never logged, printed in stack traces, or passed to sandboxes.
- **Key Rotation Protocol:** The API client and Judge service support key rotation by checking against primary and secondary environment variables during migration periods.

---

## 4. Residual Risks & Verification Checklist

| Risk Item | Residual Risk Description | Mitigating Control / Verification |
| :--- | :--- | :--- |
| **0-Day Linux Kernel Exploits** | An attacker exploiting a zero-day Linux kernel vulnerability could theoretically escape an unprivileged container. | Run on updated Linux host kernels; in future (v2), enable gVisor (`runsc`) for untrusted workloads. |
| **Worker Host Overload** | Multiple simultaneous batch requests could overwhelm host CPU/RAM. | Enforce concurrency gate (`MAX_CONCURRENT_JOBS = 4`) and queue or reject excess requests. |
| **Slow Compilation of Hostile C++ Templates** | Deeply nested C++ template metaprogramming can consume large amounts of RAM during compilation. | Compile step is subject to strict memory limit (512MB) and compilation timeout (10s). |
