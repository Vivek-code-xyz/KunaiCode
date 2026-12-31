---
phase: 03-multi-language-sandbox-execution-engine
plan: 01
status: complete
date: 2026-10-15
files_created:
  - Judge/Dockerfile.sandbox
  - Judge/sandbox/entrypoint.sh
  - Judge/src/sandbox/constants.js
  - Judge/src/sandbox/workspace.js
requirements_covered:
  - SEC-01
  - SEC-02
  - SEC-04
  - SEC-06
  - LANG-01
  - LANG-02
  - LANG-03
  - LANG-04
---

# Plan 03-01 Summary: Multi-Language Sandbox Image & Workspace Manager

## 1. Overview
Plan 03-01 authored the multi-language `judge-sandbox` Dockerfile specification, configured the unprivileged container user and entrypoint, defined fixed execution commands without shell interpolation, and implemented the ephemeral workspace lifecycle manager.

---

## 2. Key Accomplishments

1. **Multi-Language Sandbox Dockerfile (`Dockerfile.sandbox`):**
   - Packages `g++` (C++17), OpenJDK 17 LTS, Python 3, and Node.js.
   - Provisions an unprivileged non-root user `judgeuser` (`uid=10001`, `gid=10001`).
   - Configures `/workspace` working directory owned by `judgeuser`.
   - Creates `Judge/sandbox/entrypoint.sh` for clean execution.

2. **Language Configuration & Status Constants (`src/sandbox/constants.js`):**
   - Fixed compiler and runtime commands for all 4 languages:
     - `cpp`: `['g++', '-std=c++17', '-O2', 'main.cpp', '-o', 'main.out']` -> `['./main.out']`
     - `java`: `['javac', 'Main.java']` -> `['java', '-Xmx256m', '-Xss64m', 'Main']`
     - `python`: `['python3', '-u', 'main.py']`
     - `javascript`: `['node', 'main.js']`
   - Complete status and verdict enumeration mapping.

3. **Ephemeral Workspace Manager (`src/sandbox/workspace.js`):**
   - Creates unique `judge-job-<uuid>` workspaces in the temporary filesystem.
   - Guarantees deterministic, safe cleanup of workspaces with containment checks.

---

## 3. Verification
- Workspace creation, file writing, and recursive cleanup tested and confirmed.
