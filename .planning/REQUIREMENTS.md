# Requirements: CodeBramha Platform

**Core Value:** Full-stack algorithmic learning platform featuring a secure containerized judge, real-time discussions, gamified progression, persistent problem notes, and authenticated profile management.

---

## Milestone 1: Independent Judge Service (COMPLETED)

### Security & Sandbox Isolation (SEC)
- [x] **SEC-01**: Zero host execution — submitted user code is never compiled or executed directly in the host OS via shell/exec/spawn.
- [x] **SEC-02**: All user code compiles and executes inside dedicated, unprivileged sandbox containers.
- [x] **SEC-03**: Sandboxes run with network access completely disabled (`--network none`).
- [x] **SEC-04**: Sandboxes drop all Linux capabilities (`--cap-drop=ALL`), enable `no-new-privileges`, and run as non-root user.
- [x] **SEC-05**: Strict resource caps enforced by the server: CPU quota, memory limit, timeout, PID limit, and output byte limits.
- [x] **SEC-06**: Ephemeral isolated workspaces per job with deterministic cleanup.
- [x] **SEC-07**: Zero exposure of host files, environment variables, secrets, or Docker socket to the execution sandbox.

### Service Authentication & Ingress (AUTH)
- [x] **AUTH-01**: Server-to-server authentication using `Authorization: Bearer <secret>` matching `JUDGE_API_KEY`.
- [x] **AUTH-02**: Fail startup immediately if `JUDGE_API_KEY` is absent or insecurely configured in production mode.
- [x] **AUTH-03**: Timing-safe secret comparison prevents side-channel timing attacks.
- [x] **AUTH-04**: Sensitive credentials (`JUDGE_API_KEY`) are masked and never returned in logs or responses.

### API Contract & Multi-Language (API & LANG)
- [x] **API-01**: `GET /health` provides lightweight health status without leaking internal paths.
- [x] **API-02**: `POST /v1/execute` accepts single code snippet + stdin and returns execution status.
- [x] **API-03**: `POST /v1/judge` accepts code + language + array of test cases and returns aggregate verdict.
- [x] **API-04**: Strict schema validation on all inputs with 400 responses.
- [x] **API-05**: Structured, consistent error responses.
- [x] **LANG-01**: C++ execution pinned to C++17 standard using `g++`.
- [x] **LANG-02**: Java execution pinned to LTS OpenJDK (`Main.java`).
- [x] **LANG-03**: Python execution pinned to Python 3 runtime (`main.py`).
- [x] **LANG-04**: JavaScript execution pinned to Node.js LTS runtime (`main.js`).

### Batch Judging & LeetCode Backend Integration (BATCH & INTG)
- [x] **BATCH-01**: Compiled languages compile once per batch and reuse executable.
- [x] **BATCH-02**: Each test case executes in a brand new, isolated sandbox process.
- [x] **BATCH-03**: Standard verdict enumeration (`Accepted`, `Wrong Answer`, `Time Limit Exceeded`, etc.).
- [x] **BATCH-04**: Configurable early-stopping: terminates batch execution upon first failing test case.
- [x] **BATCH-05**: Robust output comparison policy: normalizes CRLF to LF, trims trailing line whitespace.
- [x] **INTG-01**: Refactor `BackEnd/src/utils/judgeClient.js` into authenticated client.
- [x] **INTG-02**: Update `BackEnd/src/Controllers/userSubmission.js` to dispatch full test case batches.
- [x] **INTG-03**: Update `BackEnd/src/Controllers/problemControll.js` to batch-verify reference solutions.
- [x] **INTG-04**: Protect hidden test case inputs and expected outputs from leaking to the browser.
- [x] **OPS-01**: Docker Compose orchestration for Judge API and sandbox container.
- [x] **OPS-02**: Comprehensive `.env.example` documentation.
- [x] **OPS-03**: Automated test suite covering unit tests, API auth, all 4 languages.
- [x] **OPS-04**: Security regression tests verifying containment.
- [x] **OPS-05**: Architecture documentation (`README.md`).
- [x] **OPS-06**: Production deployment and security documentation (`DEPLOYMENT.md`, `SECURITY.md`).

---

## Milestone 2: Auth Verification, Social Discussions, Notes & Gamification

### Email Verification & User Onboarding (AUTH-EMAIL & PROF)
- [x] **AUTH-EMAIL-01**: 6-digit OTP email verification via Gmail SMTP with an HTML template sent upon signup.
- [x] **AUTH-EMAIL-02**: Gated authentication flow: users cannot login or access protected routes until email is verified.
- [x] **PROF-01**: Username removed from signup form; users choose a unique username and bio on their Profile page.
- [x] **PROF-02**: Cloudinary profile picture integration allowing avatar upload, thumbnail generation, and storage in user record.
- [x] **PROF-03**: Dedicated Profile page (`/profile`) with bio, avatar preview/upload, solved statistics, and account settings.

### Problem Notes & Discussions (NOTES & DISC)
- [x] **NOTES-01**: Persistent user notes per problem saved in MongoDB (`UserProblemNote`), loaded automatically on problem page visit.
- [x] **NOTES-02**: Live notes saving with dirty check and save status indicators ("Saving...", "Saved").
- [x] **DISC-01**: Real-time Socket.IO discussion system partitioned by problem rooms (`problem:<id>`).
- [x] **DISC-02**: Live markdown writer & preview (Notion-style) for drafting problem solutions and questions.
- [x] **DISC-03**: Single-level comments on discussion posts with real-time broadcast.
- [x] **DISC-04**: Upvoting / downvoting (like/dislike) system for discussion posts and comments with toggle state.

### Gamification & Feature Unlocking (XP & LEAD)
- [x] **XP-01**: XP economy: 100 starter XP granted upon verified signup.
- [x] **XP-02**: XP reward on first accepted problem submission (Easy: +25 XP, Medium: +50 XP, Hard: +100 XP).
- [x] **XP-03**: XP-gated feature unlocks: spending XP to unlock AI Assistant chat and Official Solution/Editorial for a problem based on difficulty.
- [x] **XP-04**: Gated UI: lock overlays prevent access to AI chat or solution if not unlocked or user XP is insufficient.
- [x] **LEAD-01**: Global Leaderboard endpoint and UI page (`/leaderboard`) ranking users by XP and solved problem count.

### Admin Dashboard, Analytics & Dynamic Tags (ADMIN)
- [x] **ADMIN-01**: Dynamic `Tag` collection with admin CRUD endpoints (`GET/POST/PUT/DELETE /tags`) and seed defaults, replacing static single-tag enums.
- [x] **ADMIN-02**: Multi-tag problem schema: `tags: [String]` allowing up to 5 tags per problem with backward-compatible normalization for legacy data.
- [x] **ADMIN-03**: Admin analytics endpoint (`GET /admin/analytics`) aggregating user counts, problem difficulty & tag breakdowns, submission verdict distributions, and Judge health.
- [x] **ADMIN-04**: Redesigned Admin Dashboard (`adminPanel.jsx`) with KunaiCode aesthetics: KPI cards, visual distribution charts, Judge health indicator, and integrated Problems Hub with live search, filters, and quick edit/delete actions.
- [x] **ADMIN-05**: Enhanced Problem Creator and Editor with multi-tag selector (up to 5 tags), live markdown preview, resource limit controls, and clear verification error diagnostics.

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| SEC-01 to SEC-07 | Phase 3 | Complete |
| AUTH-01 to AUTH-04 | Phase 2 | Complete |
| API-01 to API-05 | Phase 2, 4 | Complete |
| LANG-01 to LANG-04 | Phase 3 | Complete |
| BATCH-01 to BATCH-05 | Phase 4 | Complete |
| INTG-01 to INTG-04 | Phase 5 | Complete |
| OPS-01 to OPS-06 | Phase 6, 7 | Complete |
| AUTH-EMAIL-01, AUTH-EMAIL-02 | Phase 8 | Complete |
| PROF-01, PROF-02, PROF-03 | Phase 8 | Complete |
| NOTES-01, NOTES-02 | Phase 9 | Complete |
| DISC-01 to DISC-04 | Phase 9 | Complete |
| XP-01 to XP-04 | Phase 10 | Complete |
| LEAD-01 | Phase 10 | Complete |
| ADMIN-01 to ADMIN-05 | Phase 15 | Complete |
