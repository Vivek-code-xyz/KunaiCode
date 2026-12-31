# Phase 5 Context: LeetCode Backend Client & Controller Integration

**Phase Goal:** Integrate the main LeetCode backend (`BackEnd/`) with the new independent Judge service using authenticated batch requests, eliminating sequential loop overhead, protecting hidden test cases, and maintaining seamless frontend compatibility.

## Input Documents
- [PROJECT.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/PROJECT.md)
- [REQUIREMENTS.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/REQUIREMENTS.md)
- [ROADMAP.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/ROADMAP.md)
- [SPECIFICATION.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/SPECIFICATION.md)
- [THREAT_MODEL.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/THREAT_MODEL.md)

## Decisions
- **D-01 (Backend-to-Backend Bearer Authentication):**
  - All calls from `BackEnd/src/utils/judgeClient.js` to the Judge service include `Authorization: Bearer ${process.env.JUDGE_API_KEY}`.
  - Fall back safely to `'dev-insecure-judge-key-change-in-production'` in non-production environments to match `Judge/src/config/index.js`.
  - The API key remains strictly server-side; it is never exposed in client bundles or frontend network traffic.
- **D-02 (Batch Submission Dispatching):**
  - In `userSubmission.js` (`submitCode`), replace sequential test case loops with a single call to `judgeBatchSubmission({ language, code, testCases, options: { stopOnFirstFailure: true } })`.
  - In `userSubmission.js` (`runCode`), replace sequential test case loops with a single call to `judgeBatchSubmission({ language, code, testCases, options: { stopOnFirstFailure: false } })`.
- **D-03 (Reference Code Batch Verification):**
  - In `problemControll.js` (`createProblem` and `updateProblem`), verify each reference solution against all visible and hidden test cases in a single batch call rather than performing $N \times M$ sequential HTTP requests.
- **D-04 (Hidden Test Case Privacy - INTG-04):**
  - In `submitCode`, response payloads must NEVER include test case input, expected output, or actual output of hidden test cases.
  - Responses strictly return `{ status, passed, total, errorMessage, verdict }` matching the frontend expectations in `ProblemPage.jsx`.
- **D-05 (Backward-Compatible Client Wrapper):**
  - Retain a compatibility export for `judgeSubmission({ language, completeCode, input, expectedOutput }, timeLimit)` in `judgeClient.js` to prevent breaking any unmigrated code paths.

## Scope Fences
- Phase 5 modifies `BackEnd/src/utils/judgeClient.js`, `BackEnd/src/Controllers/userSubmission.js`, `BackEnd/src/Controllers/problemControll.js`, `BackEnd/.env.example`, and creates backend integration tests in `BackEnd/test/`.
- Frontend code (`FrontEnd/`) is already tested against these response contracts and should not require breaking modifications.
- Operational packaging (`docker-compose.yml`, VM setup documentation) is deferred to Phase 6.
