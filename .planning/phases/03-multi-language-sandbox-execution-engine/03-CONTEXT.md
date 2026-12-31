# Phase 3 Context: Multi-Language Sandbox Execution Engine

**Phase Goal:** Implement the containerized sandbox execution engine supporting C++17, Java LTS, Python 3, and Node.js with strict resource caps and zero host execution.

## Input Documents
- [PROJECT.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/PROJECT.md)
- [REQUIREMENTS.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/REQUIREMENTS.md)
- [ROADMAP.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/ROADMAP.md)
- [SPECIFICATION.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/SPECIFICATION.md)
- [THREAT_MODEL.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/THREAT_MODEL.md)

## Decisions
- **D-01 (Multi-Language Sandbox Image `judge-sandbox`):** Build a hardened Alpine or Debian-slim base image containing:
  - `g++` (C++17 toolchain)
  - `openjdk-17-jdk-headless` (Java LTS toolchain)
  - `python3` (Python 3 runtime)
  - `nodejs` (Node.js LTS runtime)
  - Dedicated unprivileged user: `judgeuser` (`uid=10001`, `gid=10001`).
- **D-02 (Container Lifecycle & Security Enclosures):**
  - Containers are spawned ephemeral with `--rm`.
  - Network strictly disabled: `--network none`.
  - All Linux capabilities dropped: `--cap-drop=ALL`.
  - Privilege escalation disabled: `--security-opt no-new-privileges:true`.
  - Resource bounds: `--cpus 1.0`, `--memory 256m`, `--memory-swap 256m`, `--pids-limit 64`.
  - Read-only root filesystem with an ephemeral bounded writable tmpfs at `/workspace`.
- **D-03 (Compilation vs Execution Pipeline):**
  - For compiled languages (C++, Java), compilation runs as a distinct sandboxed container step producing an executable/class in the job workspace volume.
  - Execution runs the binary with stdin piped through a bounded stream.
- **D-04 (Process Supervision & Output Limits):**
  - Wall-clock timeout enforced by Node.js timer triggering `docker kill` on timeout.
  - Stdout/stderr byte tracking truncating output at `MAX_STDOUT_BYTES` (64KB) and returning `OUTPUT_LIMIT_EXCEEDED` / `Output Limit Exceeded`.
- **D-05 (Deterministic Cleanup):**
  - Every job allocates an ephemeral directory/volume `workspace-<uuid>` that is guaranteed to be deleted in a `finally` block on all outcomes (success, error, timeout, kill).
- **D-06 (Modular Sandbox Driver):**
  - Implement a `SandboxRunner` abstraction interface with a `DockerSandboxRunner` and a pluggable test/mock driver for environments where Docker Desktop daemon is not active during local unit tests.

## Scope Fences
- Phase 3 delivers the container definition and the core execution engine (`execute` and `compile`).
- Batch judging orchestration and backend integration follow in Phase 4 and Phase 5.
