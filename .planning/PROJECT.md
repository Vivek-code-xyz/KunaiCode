# Independent Judge Service (Private Judge0 Engine)

## What This Is

A fully independent, self-hosted, secure code execution and automated judging service tailored for the private LeetCode clone backend. It exposes authenticated, versioned HTTP APIs (`/health`, `/v1/execute`, `/v1/judge`) to compile and execute untrusted user code (C++, Java, Python, JavaScript) inside hardened, network-isolated sandboxes with deterministic resource quotas, replacing the insecure host-level execution architecture.

## Core Value

Secure, isolated, reproducible execution and batch judging of untrusted code without risking host compromise, data leaks, or service disruption.

## Requirements

### Validated

(None yet — transitioning from legacy prototype to independent hardened service)

### Active

- [ ] **SEC-01**: The service never executes untrusted submitted code on the API host process (all compilation/execution must occur inside isolated sandboxes).
- [ ] **SEC-02**: Sandboxes operate without host Docker socket access, without host project mounts, with disabled networking (`--network none`), non-root execution, dropped capabilities, and strict resource quotas (CPU, RAM, PID, wall-clock, output byte limits).
- [ ] **AUTH-01**: Server-to-server authentication via high-entropy `JUDGE_API_KEY` passed as `Authorization: Bearer <secret>` on all execution and judging endpoints.
- [ ] **API-01**: Clean versioned API offering `GET /health`, `POST /v1/execute` (single run against stdin), and `POST /v1/judge` (batch judging against test cases).
- [ ] **LANG-01**: Pinned runtime support for C++17 (`g++`), Java (OpenJDK, `Main` class), Python 3, and JavaScript (Node.js).
- [ ] **BATCH-01**: Batch judging executes compilation once per submission, runs each test case in a fresh isolated process, stops early on first failure, and normalizes output (handling CRLF, trailing spaces, final newlines).
- [ ] **INTG-01**: Complete integration with LeetCode `BackEnd` (`BackEnd/src/utils/judgeClient.js`, `problemControll.js`, `userSubmission.js`) using server-side environment variables and batch judging.
- [ ] **OPS-01**: Docker Compose setup for local development, configuration templates (`.env.example`), test suites, and documentation (`README.md`, `DEPLOYMENT.md`, `SECURITY.md`).

### Out of Scope

- Multi-tenant public SaaS features (billing, user registration, multi-organization isolation) — this service is strictly private infrastructure for one trusted LeetCode backend.
- Complex distributed message brokers (Kafka, RabbitMQ, Kubernetes) — first version targets a single VM with minimal footprint.
- Arbitrary package installation (`pip install`, `npm install`) during user code execution — runtimes are strictly pinned and pre-baked.
- Direct browser access or public CORS exposure — the Judge API is never accessible from the user browser.

## Context

- **Current State:** The workspace contains an existing `Judge/` prototype directory and `Judge.zip`. However, `Judge/src/services/Piston.js` executes untrusted submissions directly on the host machine using Node.js `child_process.exec` and `child_process.spawn`. It lacks authentication, sandbox boundaries, batch evaluation, and resource governance.
- **Backend Flow:** In `BackEnd`, problems store `visibleTestCases` and `hiddenTestCases`. When a user submits or creates a problem, the backend loops over test cases sequentially making individual HTTP requests to `http://localhost:5055/judge`. This produces significant HTTP overhead and lacks unified compilation state.
- **Source of Truth:** Architectural requirements, security invariants, API specifications, and deliverable definitions are defined in `JUDGE_SERVICE_AGENT_INSTRUCTIONS.md`.

## Constraints

- **Security:** Defense-in-depth isolation; unprivileged containers with dropped Linux capabilities, network isolation, no host credentials or file mounts.
- **Host Runtime:** Must run cleanly on developer machines (Windows with Docker Desktop / WSL2) and deploy to low-cost or free-tier Linux VMs (x86_64 or ARM64).
- **Transport Security:** HTTP/HTTPS + Bearer token between LeetCode backend and Judge service; secrets must never leak into responses, error dumps, or logs.
- **Independence:** The Judge service repository must have zero imports or database dependencies from the LeetCode backend.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Dedicated container sandbox runner | Host process execution is an unacceptable security vulnerability. Ephemeral containers guarantee clean slate per test case. | ⏳ Pending |
| Batch `/v1/judge` API endpoint | Compiling once per batch and running tests in memory/disk isolation drastically cuts execution latency and matches LeetCode judge semantics. | ⏳ Pending |
| Bearer token authentication | Minimal overhead, highly secure for private server-to-server integration between LeetCode backend and Judge service. | ⏳ Pending |
| Refactor `BackEnd/src/utils/judgeClient.js` | Switch backend from looping single-run calls to sending the full batch payload directly to `/v1/judge`. | ⏳ Pending |

---
*Last updated: 2026-10-14 after initial GSD initialization from JUDGE_SERVICE_AGENT_INSTRUCTIONS.md*
