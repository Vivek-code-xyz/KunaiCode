# Phase 10 Context: Gamified XP Economy, Problem Feature Unlocks & Leaderboard

**Phase Goal:** Implement a comprehensive XP economy where users earn XP for problem submissions, spend XP to unlock AI hints, official solutions, and video editorials based on problem complexity, with secure backend gating, locked UI states, and a global leaderboard.

## Input Documents
- [PROJECT.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/PROJECT.md)
- [REQUIREMENTS.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/REQUIREMENTS.md)
- [ROADMAP.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/ROADMAP.md)

## Decisions

- **D-01 (XP Rewards on Submissions):**
  - Award difficulty-based XP on the user's first accepted solve for a problem:
    - Easy: +25 XP
    - Medium: +50 XP
    - Hard: +100 XP
    - Fallback: +25 XP
  - Deduplication: Verified via `user.problemSolved`. If `problemId` is already in `user.problemSolved`, no additional XP is awarded.
  - Return `earnedXp` and `currentXp` in `POST /submit/:id` response so frontend can notify the user immediately.

- **D-02 (Feature Unlock Cost Model):**
  - Complexity-scaled XP costs for unlocking hints and solutions per problem:
    - **Easy:** AI Chat = 10 XP | Solutions = 20 XP | Editorial = 15 XP
    - **Medium:** AI Chat = 25 XP | Solutions = 40 XP | Editorial = 30 XP
    - **Hard:** AI Chat = 50 XP | Solutions = 80 XP | Editorial = 60 XP
  - Admin bypass: Users with `role: "admin"` automatically have all features unlocked without XP deduction.

- **D-03 (Backend Unlock & Gating APIs):**
  - Model: Update `User` schema in `BackEnd/src/models/user.js`:
    ```javascript
    unlockedProblems: [
      {
        problemId: { type: Schema.Types.ObjectId, ref: 'problem' },
        unlockedAI: { type: Boolean, default: false },
        unlockedSolution: { type: Boolean, default: false },
        unlockedEditorial: { type: Boolean, default: false }
      }
    ]
    ```
  - Endpoints in `unlockController.js` and `problemSet.js`:
    - `GET /problem/:id/unlock-status`: Returns `{ unlockedAI, unlockedSolution, unlockedEditorial, costs, currentXp, isAdmin }`.
    - `POST /problem/:id/unlock`: Body `{ feature: 'ai' | 'solution' | 'editorial' }`. Validates balance, deducts XP, marks unlocked, and returns updated state.
  - API Security Enforcement:
    - `POST /ai/chat`: Verify `problemId` in request; if user has not unlocked AI and is not admin, reject with 403 Forbidden.
    - `GET /problem/:id`: If caller is authenticated user without solution unlock, omit/mask `referenceCode`. If without editorial unlock, omit `videoUrl` and `videoDescription`. When unlocked, return complete fields.

- **D-04 (Frontend Gated UI on ProblemPage):**
  - In `FrontEnd/src/pages/ProblemPage.jsx`:
    - Fetch unlock status on load.
    - Render a sleek `FeatureLockOverlay` on AI, Solutions, and Editorial tabs when locked:
      - Lock icon, feature name, difficulty-scaled cost in XP.
      - User's current XP balance.
      - "Unlock with X XP" CTA button.
      - If user balance < cost: disable button, show "Insufficient XP — Solve problems to earn XP" warning.
      - Upon unlocking, trigger celebration/toast and smoothly reveal content.

- **D-05 (Global Leaderboard API & Page):**
  - Backend: `GET /user/leaderboard` in `userAuth.js` or `profileRouter.js`:
    - Aggregates top users sorted by `xp: -1`, `problemsSolvedCount: -1`.
    - Returns top 50 users: `{ rank, _id, username, firstName, lastName, avatar, xp, problemsSolvedCount }`.
    - Appends current user's personal rank information.
  - Frontend:
    - Route `/leaderboard` in `FrontEnd/src/App.jsx`.
    - Page `FrontEnd/src/pages/Leaderboard.jsx` featuring:
      - Top 3 Podium (Gold, Silver, Bronze badges) with avatars, XP badges, and solved counts.
      - Ranked tabular view for users #4 to #50.
      - CodeBramha Dark/Light theme styling.
    - Navbar link with `Trophy` icon added to `Homepage.jsx` and header navigation.

- **D-06 (Environment Documentation):**
  - All secret keys (`GEMINI_API`, `CLOUDINARY_*`, `EMAIL_*`, `JUDGE_*`) documented in `BackEnd/.env.example`.
