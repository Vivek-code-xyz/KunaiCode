# Phase 8 Context: Email Verification, Onboarding & User Profile

**Phase Goal:** Implement a reliable email verification flow on signup using Gmail SMTP OTP codes, remove username from signup, require unique username and bio setup on a dedicated Profile page, and enable avatar uploads via Cloudinary.

## Input Documents
- [PROJECT.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/PROJECT.md)
- [REQUIREMENTS.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/REQUIREMENTS.md)
- [ROADMAP.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/ROADMAP.md)

## Decisions

- **D-01 (User Model Refactoring):**
  - Add `isVerified` (Boolean, default: false).
  - Add `verificationCode` (String, nullable) and `verificationCodeExpires` (Date, nullable).
  - Add `username` (String, unique: true, sparse: true, trim: true, minLength: 3, maxLength: 25) - allowed to be null initially until user completes onboarding on profile.
  - Add `bio` (String, maxLength: 250, default: "").
  - Add `avatar` (String, default: "https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg" or clean SVG avatar).
  - Add `xp` (Number, default: 100) — granting 100 starting XP upon email verification.
  - Add `unlockedProblems` ([{ problemId: ObjectId, unlockedAI: Boolean, unlockedSolution: Boolean }]).

- **D-02 (Email Verification Architecture):**
  - Use `nodemailer` with Gmail SMTP service.
  - Configuration in `BackEnd/.env`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` with dummy fallback credentials in `.env.example`.
  - When user signs up:
    - User document created with `isVerified: false`.
    - 6-digit cryptographic numeric OTP generated with 15-minute expiration.
    - Code sent via Nodemailer using an HTML email template with CodeBramha branding.
    - No JWT auth cookie issued on signup; returns `{ message: "Verification code sent to email", email }`.
  - Endpoint `POST /user/verify-email`:
    - Expects `{ emailId, code }`.
    - Validates code matches and is not expired.
    - Sets `isVerified: true`, clears `verificationCode` and `verificationCodeExpires`.
    - Generates and returns JWT token in `token` cookie and JSON payload.
  - Endpoint `POST /user/resend-code`:
    - Generates new 6-digit code and resends email (enforcing 60-second cooldown).
  - Login Guard:
    - In `login` controller, if `!user.isVerified`, return `403 Forbidden` with `{ message: "Email not verified", requiresVerification: true, emailId: user.emailId }`.

- **D-03 (Signup & Profile Onboarding UX):**
  - In `FrontEnd/src/pages/Signup.jsx`:
    - Remove username field; collect First Name, Last Name (optional), Email, and Password.
    - On submit, navigate to `/verify-email?email=<email>`.
  - In `FrontEnd/src/pages/VerifyEmail.jsx`:
    - 6-digit input fields, resend button with timer, and automatic submission.
    - Upon verification, user is authenticated and redirected to `/profile` if `username` is unset, or `/` if already set.

- **D-04 (Cloudinary Avatar Upload & Profile Management):**
  - Cloudinary SDK configured in `BackEnd/src/config/cloudinary.js` using `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
  - Endpoint `POST /user/profile/avatar`:
    - Uses `multer` memory storage to receive image file (JPEG, PNG, WebP <= 5MB).
    - Streams buffer to Cloudinary `codebramha/avatars` folder.
    - Updates `user.avatar` in MongoDB and returns `{ avatarUrl }`.
  - Endpoint `PATCH /user/profile`:
    - Allows updating `username` (checks case-insensitive uniqueness among other users), `bio`, `firstName`, `lastName`.
  - Endpoint `GET /user/profile`:
    - Returns full user profile data including solved problems count, XP, rank, submissions, and account info.
  - In `FrontEnd/src/pages/Profile.jsx`:
    - Visual profile header with avatar change button (camera icon), live preview, and image upload progress.
    - Username input with debounce uniqueness check or submit validation.
    - Bio textarea with character counter.
    - Stats dashboard showing Total Solved, XP, Account Age, and recent activity.

## Scope Fences
- Only modifies `BackEnd/src/models/user.js`, `BackEnd/src/Controllers/userAuthControll.js`, `BackEnd/src/routes/userAuth.js`, new `BackEnd/src/utils/emailService.js`, new `BackEnd/src/Controllers/profileController.js`, new `BackEnd/src/routes/profileRouter.js`, and corresponding Frontend pages (`Signup.jsx`, new `VerifyEmail.jsx`, new `Profile.jsx`).
- Problem Notes and Discussions are strictly fenced into Phase 9.
- Gamified XP rewards for problem solving and Leaderboard are strictly fenced into Phase 10.
