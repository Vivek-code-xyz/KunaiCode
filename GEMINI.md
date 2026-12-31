# Independent Judge Service (Private Judge0 Engine)

## Project Context
This workspace contains a LeetCode clone comprising:
- `FrontEnd/`: React + Vite frontend application.
- `BackEnd/`: Express + MongoDB backend handling authentication, problems, and submissions.
- `Judge/`: Independent code judging service being refactored from an insecure host-execution prototype into a hardened, sandboxed execution service.
- `JUDGE_SERVICE_AGENT_INSTRUCTIONS.md`: Primary architectural specification and source of truth for the Judge service.

## Core Architecture Principles
1. **Never Execute on Host:** User code must never run directly on the host using `exec`, `spawn`, or shell commands. All execution and compilation must take place inside an isolated Docker sandbox container.
2. **Hard Resource Limits:** Ephemeral sandbox containers must enforce CPU quotas, memory limits, process count (`pids-limit`), output byte limits, wall-clock timeouts, and no network access (`--network none`).
3. **Backend-to-Backend Authentication:** The Judge service requires `Authorization: Bearer <JUDGE_API_KEY>` for all execution endpoints. The browser never communicates with the Judge service or receives the key.
4. **Batch Judging:** `/v1/judge` accepts batches of test cases, compiles code once per submission (C++/Java), runs each test in a clean process, and stops early on the first failure.
5. **Standard Output Normalization:** Strip carriage returns (CRLF -> LF), trim trailing line whitespace and terminal newlines, while preserving semantic spacing.

## GSD Workflow Guidelines
This project is managed using GSD (Get Stuff Done). Planning artifacts are in `.planning/`:
- `.planning/PROJECT.md`: Living context, scope, constraints, and key decisions.
- `.planning/REQUIREMENTS.md`: Scoped functional and non-functional requirements with REQ-IDs.
- `.planning/ROADMAP.md`: Phase breakdown (Phases 1-7), success criteria, and plans.
- `.planning/STATE.md`: Memory and current progress tracker.

Next workflow step: Run `/gsd-plan-phase 1` to create execution plans for Phase 1 (Discovery & Specification Alignment).
