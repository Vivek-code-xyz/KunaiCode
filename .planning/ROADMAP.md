# Roadmap: CodeBramha Platform

## Overview

CodeBramha is a full-stack algorithmic coding platform featuring an independent containerized execution judge, real-time discussion communities, gamified progression (XP & Leaderboard), persistent problem notes, Cloudinary-backed profiles, and SMTP email verification.

---

## Milestone 1: Independent Judge Service (Phases 1-7) - [COMPLETE]

- [x] **Phase 1: Discovery & Specification Alignment** - Audit legacy prototype, finalize API contracts, and define sandbox threat model. (completed 2026-10-14)
- [x] **Phase 2: Core Service Architecture & Authentication** - Establish independent service boundary, HTTP API routing, Bearer authentication, and input validation schemas. (completed 2026-10-14)
- [x] **Phase 3: Multi-Language Sandbox Execution Engine** - Build multi-language sandbox container runtime with CPU, memory, PID, network isolation, and ephemeral workspace cleanup. (completed 2026-10-15)
- [x] **Phase 4: Batch Judging & Output Normalization Engine** - Implement batch test-case execution, single-compilation reuse, early stopping, and standard verdict evaluation. (completed 2026-10-15)
- [x] **Phase 5: LeetCode Backend Client & Controller Integration** - Upgrade LeetCode backend client to batch judging, update controllers, and enforce hidden test protection. (completed 2026-10-15)
- [x] **Phase 6: Production Packaging & Operational Documentation** - Docker Compose orchestration, environment configuration templates, and comprehensive deployment/security documentation. (completed 2026-10-15)
- [x] **Phase 7: Automated Verification & Security Hardening Audit** - Comprehensive integration test suite across all 4 languages, timeout/resource limits, and security escape resistance. (completed 2026-10-15)

---

## Milestone 2: Auth Verification, Social Discussions, Notes & Gamification (Phases 8-10)

- [x] **Phase 8: Email Verification, Onboarding & User Profile (Cloudinary)** - Gmail SMTP 6-digit OTP email verification, secure signup/login gate, profile management with unique username creation, bio, and Cloudinary avatar uploads. (completed 2026-10-15)
- [x] **Phase 9: Persistent Problem Notes & Real-Time Socket.IO Discussions** - MongoDB-persisted problem notes for each user, Socket.IO live problem discussion room with Notion-style live markdown writing, single-level comments, and upvoting/downvoting. (completed 2026-10-15)
- [x] **Phase 10: Gamified XP Economy, Problem Feature Unlocks & Leaderboard** - Problem-solving XP rewards, initial signup XP grant, XP-gated AI assistant & editorial solution unlocks, and a real-time global leaderboard. (completed 2026-10-15)
- [ ] **Phase 11: Password Reset Flow & GitHub OAuth Authentication** - Secure email-based forgot & reset password flow with Gmail SMTP OTP, and one-click GitHub OAuth authentication with auto user provisioning.

---

## Phase Details

### Phase 8: Email Verification, Onboarding & User Profile (Cloudinary)
**Goal**: Introduce a secure email verification flow on signup using Gmail SMTP OTP codes, remove username from signup, require unique username and bio setup on a dedicated Profile page, and enable avatar uploads via Cloudinary.
**Depends on**: Milestone 1
**Requirements**: [AUTH-EMAIL-01, AUTH-EMAIL-02, PROF-01, PROF-02, PROF-03]
**Success Criteria**:
  1. Signup requires name, email, and password; sends a 6-digit OTP code to the user's email with an HTML template and does not authenticate until verified.
  2. A verification screen `/verify-email` accepts the OTP code and activates the account, granting 100 starter XP.
  3. User is directed to `/profile` to create their unique username, update their bio, and upload a custom profile picture using Cloudinary.
  4. User authentication middleware checks `isVerified` status before granting access to protected routes.
**Plans**: 2 plans
- [x] 08-01: Backend email verification engine with Gmail SMTP transport, OTP generation/validation endpoints, updated User model, and verification UI page.
- [x] 08-02: Cloudinary avatar upload pipeline, profile update endpoints, unique username validation, and comprehensive Frontend Profile page.

### Phase 9: Persistent Problem Notes & Real-Time Socket.IO Discussions
**Goal**: Persist user notes per problem to MongoDB and implement a real-time problem discussion hub powered by Socket.IO with live markdown writing, comments, and voting.
**Depends on**: Phase 8
**Requirements**: [NOTES-01, NOTES-02, DISC-01, DISC-02, DISC-03, DISC-04]
**Success Criteria**:
  1. Problem Notes tab loads previously saved notes from MongoDB and auto-saves/manually saves notes with visual feedback.
  2. Problem discussions use Socket.IO rooms partitioned by problem ID for instant post broadcasts and live synchronization.
  3. Discussion editor supports live markdown formatting (Notion-style) with syntax highlighting for code snippets.
  4. Users can post single-level comments on discussions and toggle like/dislike votes on both posts and comments.
**Plans**: 2 plans
- [x] 09-01: Persistent Problem Notes API and ProblemPage Notes tab integration.
- [x] 09-02: Socket.IO discussion backend, DiscussionPost/Comment schemas, live markdown editor, comments, and upvoting system.

### Phase 10: Gamified XP Economy, Problem Feature Unlocks & Leaderboard
**Goal**: Implement a gamified XP economy where users earn XP for problem submissions and spend XP to unlock AI hints and editorial solutions, complete with a global leaderboard.
**Depends on**: Phase 9
**Requirements**: [XP-01, XP-02, XP-03, XP-04, LEAD-01]
**Success Criteria**:
  1. Users receive 100 starter XP on verified signup, and earn difficulty-based XP (Easy +25, Medium +50, Hard +100) upon their first accepted solution for any problem.
  2. AI Assistant chat and Official Solution tabs are locked by default until unlocked using XP (deducting costs scaled by problem difficulty).
  3. If user XP is below the unlock threshold, the UI disables access and prompts the user to solve more problems to earn XP.
  4. Global Leaderboard endpoint and page (`/leaderboard`) ranks all users by XP and problems solved with podium highlights.
  5. All new configuration variables (SMTP, Cloudinary, XP tiers) documented in `.env.example`.
**Plans**: 2 plans
- [x] 10-01: XP transactions, submission reward hooks, feature unlock verification backend, and gated AI/solution tab frontend UI.
- [x] 10-02: Global Leaderboard API, rankings aggregator, and Frontend Leaderboard page.

### Phase 11: Password Reset Flow & GitHub OAuth Authentication
**Goal**: Implement an end-to-end forgot/reset password flow using Gmail SMTP OTP codes, and provide seamless GitHub OAuth social login with automatic user provisioning.
**Depends on**: Phase 8, Phase 10
**Requirements**: [AUTH-RESET-01, AUTH-RESET-02, AUTH-GITHUB-01, AUTH-GITHUB-02]
**Success Criteria**:
  1. `/user/forgot-password` generates a 6-digit reset OTP with 15-minute expiration and delivers a branded KunaiCode HTML reset email via Gmail SMTP.
  2. `/user/reset-password` validates the OTP, updates the user's password with `bcrypt`, clears reset tokens, and invalidates stale reset attempts.
  3. `/user/auth/github` redirects to GitHub OAuth; `/user/auth/github/callback` exchanges code for access token, fetches profile/email, links or provisions the user in MongoDB, and sets a JWT cookie before redirecting to `/problems`.
  4. Frontend provides dedicated, minimalist `/forgot-password` and `/reset-password` pages styled with the KunaiCode aesthetic, supporting both Light and Dark (`#1c1c1c`) themes.
  5. Login page "Continue with GitHub" button triggers the live OAuth flow.
  6. New environment variables (`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `FRONTEND_URL`) documented with step-by-step setup guide.
**Plans**: 2 plans
- [ ] 11-01: Backend forgot/reset password endpoints, reset email templates, GitHub OAuth callback controller, and User model updates.
- [ ] 11-02: Frontend Forgot Password page, Reset Password page, GitHub OAuth redirect integration, and creative visual assets with ChatGPT prompts.

### Phase 12: Interactive Practice Page & Topic Tag Navigation
**Goal**: Build a professional, responsive Practice Page featuring a 75/25 split layout with infinite scrolling problem list and an independently scrollable topic tag panel with isometric icons, difficulty/search/sort filters, and favorite management.
**Depends on**: Phase 10
**Requirements**: [PRACT-01, PRACT-02, PRACT-03, PRACT-04]
**Success Criteria**:
  1. Practice page (`/practice`) renders a 2-column layout (75% problem table, 25% tag panel) with standalone KunaiCode sidebar and independent scroll containers.
  2. Main problem table displays favorite, index, title, difficulty, acceptance rate, tags, and action button with infinite scrolling.
  3. Search input supports titles, tags, and keywords with debouncing; difficulty filters and multi-mode sorting with a one-click Reset button.
  4. Right tag panel features cards with custom isometric illustrations, problem counts, user-solved progress bar, tag search, and one-click filtering.
  5. Both dark and light themes supported cleanly according to KunaiCode design guidelines.
**Plans**: 1 plan
- [x] 12-01: Practice Page implementation with PracticeToolbar, ProblemTable, ProblemRow, TagPanel, TagCard, ProblemSkeleton, and useInfiniteProblems hook. (completed 2026-10-18)

### Phase 13: Submissions Module (History & Details Dashboard)
**Goal**: Build a complete, production-ready Submissions history dashboard with analytics, filters, and pagination, alongside a dedicated individual submission details page with code viewer, percentile performance curves, testcase inspection, and interactive custom test runner.
**Depends on**: Phase 12
**Requirements**: [SUBM-01, SUBM-02, SUBM-03, SUBM-04, SUBM-05, SUBM-06]
**Success Criteria**:
  1. Submissions page (`/submissions`) renders top overview cards (total submissions, acceptance rate, average runtime, language breakdown), activity timeline, verdict donut chart, multi-criteria filters, and paginated table.
  2. Clicking a submission opens `/submissions/:id` with breadcrumbs, verdict banner, beats percentiles (runtime & memory), testcase inspection, syntax-highlighted code with copy button, and custom test runner.
  3. All data aggregated directly from MongoDB via optimized, authenticated endpoints with ownership checks and hidden test protection.
  4. Both pages fully responsive in dark and light themes matching KunaiCode charcoal & emerald design language.
**Plans**: 1 plan
- [x] 13-01: Submissions Module backend endpoints, aggregation pipelines, SubmissionsPage, SubmissionDetailsPage, and automated tests. (completed 2026-10-19)

### Phase 14: Problem Creation Flow & Judge Input/Code Transformation
**Goal**: Normalize raw code and test cases across the problem creation flow and judge execution pipeline, converting literal `\n`, `\t`, CRLF to real LF/tabs, stripping BOM/non-breaking spaces, and updating frontend testcase inputs to multi-line textareas.
**Depends on**: Phase 5, Phase 13
**Requirements**: [CLEAN-01, CLEAN-02, CLEAN-03, CLEAN-04, CLEAN-05]
**Success Criteria**:
  1. Literal `\n`, `\t`, `\r\n` escape sequences in problem test cases (`input`, `expectedOutput`) are safely transformed to runtime standard input and normalized expected outputs.
  2. Source code containing BOM, non-breaking spaces, Windows CRLF, or stringified raw code is sanitized before compilation and sandbox execution.
  3. `CreateProblem.jsx` and `UpdateProblem.jsx` provide multi-line `<textarea>` inputs for testcases in `font-mono` and remove unsupported languages.
  4. Judge validator schema applies boundary sanitization for `/v1/judge` and `/v1/execute`.
  5. BackEnd and Judge automated test suites pass with new test cases.
**Plans**: 1 plan
- [x] 14-01: Problem creation sanitization, code/input transformation helpers, frontend UX updates, and automated tests. (completed 2026-10-22)

### Phase 15: Admin Dashboard Redesign, Platform Analytics & Dynamic Tag Management
**Goal**: Overhaul the Admin Dashboard with real-time site analytics and system health metrics, transform problem tags into an admin-controlled dynamic multi-tag system (up to 5 tags per problem), modernize problem creation/editing with markdown preview and enhanced fields, and upgrade frontend tag consumption platform-wide.
**Depends on**: Phase 14
**Requirements**: [ADMIN-01, ADMIN-02, ADMIN-03, ADMIN-04, ADMIN-05]
**Success Criteria**:
  1. Dynamic `Tag` collection with admin CRUD endpoints (`GET/POST/PUT/DELETE /tags`) and seed defaults, replacing the static single-tag enum with an array of up to 5 tags per problem.
  2. `GET /admin/analytics` provides comprehensive site metrics: user counts, problem difficulty & tag breakdowns, submission verdict/language statistics, and Judge service connectivity.
  3. Redesigned Admin Dashboard (`adminPanel.jsx`) with KunaiCode aesthetics: KPI cards, visual distribution charts, Judge health indicator, and integrated Problems Hub with live search, filters, and quick edit/delete actions.
  4. Modernized `CreateProblem.jsx` and `UpdateProblem.jsx` supporting multi-tag selection (1-5 tags from API), markdown live preview, resource limit controls, and clear verification error diagnostics.
  5. BackEnd test suite passes with new tag and analytics tests, and FrontEnd builds cleanly with zero errors.
**Plans**: 2 plans
- [x] 15-01: Dynamic Tag model, multi-tag schema upgrade, admin analytics engine, and backend tests. (completed 2026-10-23)
- [x] 15-02: Admin dashboard redesign with analytics visuals, dynamic tag manager UI, upgraded problem creator/editor, and frontend multi-tag integration. (completed 2026-10-23)

### Phase 16: LeetCode-Style Function Judging Engine
**Goal**: Convert judge from stdin/stdout to LeetCode-style function problems using Solution class stubs, hidden drivers, typed JSON serialization, and nonce marker separation while preserving 100% backward compatibility for stdio problems.
**Depends on**: Phase 4, Phase 5, Phase 14
**Requirements**: [FUNC-01, FUNC-02, FUNC-03, FUNC-04, FUNC-05]
**Success Criteria**:
  1. Problem schema supports `kind: "stdio" | "function"` (default `stdio`), `signature`, and `compare`.
  2. Type vocabulary maps scalars and arrays across languages; C++ and Python generators produce stubs, preludes, and drivers.
  3. Batch judge runs function submissions, isolates user stdout from `@@KUNAI:<NONCE>@@<json>` markers, and evaluates exact deep equality.
  4. "Two Sum" migrated to function problem end-to-end; frontend displays compact parameter formatting.
  5. BackEnd test suite and Judge test suite pass with new function problem suites.
**Plans**: 1 plan
- [x] 16-01: Function problems engine (Phase 1: scalars, arrays, Python + C++, exact compare, Two Sum migration, frontend formatting). (completed 2026-10-23)

---

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Discovery & Specification Alignment | 1/1 | Complete | 2026-10-14 |
| 2. Core Service Architecture & Authentication | 2/2 | Complete | 2026-10-14 |
| 3. Multi-Language Sandbox Execution Engine | 2/2 | Complete | 2026-10-15 |
| 4. Batch Judging & Output Normalization Engine | 2/2 | Complete | 2026-10-15 |
| 5. LeetCode Backend Client & Controller Integration | 2/2 | Complete | 2026-10-15 |
| 6. Production Packaging & Operational Documentation | 1/1 | Complete | 2026-10-15 |
| 7. Automated Verification & Security Hardening Audit | 1/1 | Complete | 2026-10-15 |
| 8. Email Verification, Onboarding & User Profile | 2/2 | Complete | 2026-10-15 |
| 9. Persistent Problem Notes & Real-Time Discussions | 2/2 | Complete | 2026-10-15 |
| 10. Gamified XP Economy & Leaderboard | 2/2 | Complete | 2026-10-15 |
| 11. Password Reset & GitHub OAuth | 0/2 | In Progress | - |
| 12. Interactive Practice Page & Topic Tag Navigation | 1/1 | Complete | 2026-10-18 |
| 13. Submissions Module (History & Details) | 1/1 | Complete | 2026-10-19 |
| 14. Problem Creation & Judge Input Transformation | 1/1 | Complete | 2026-10-22 |
| 15. Admin Dashboard, Analytics & Dynamic Tags | 2/2 | Complete | 2026-10-23 |
| 16. Function Judging Engine (Phase 1) | 1/1 | Complete | 2026-10-23 |






