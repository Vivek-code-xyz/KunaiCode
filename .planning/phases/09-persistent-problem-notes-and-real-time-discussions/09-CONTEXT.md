# Phase 9 Context: Persistent Problem Notes & Real-Time Socket.IO Discussions

**Phase Goal:** Upgrade problem notes from local ephemeral storage to persistent MongoDB storage with seamless loading/saving, and implement a real-time discussion forum for every problem using Socket.IO, Notion-style live markdown authoring, single-level comments, and toggleable upvoting/downvoting.

## Input Documents
- [PROJECT.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/PROJECT.md)
- [REQUIREMENTS.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/REQUIREMENTS.md)
- [ROADMAP.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/ROADMAP.md)

## Decisions

- **D-01 (Problem Notes Persistence Model):**
  - Model `ProblemNote` in `BackEnd/src/models/problemNote.js`:
    - `userId`: `ObjectId` (ref: 'user', required)
    - `problemId`: `ObjectId` (ref: 'problem', required)
    - `content`: String (default: "")
    - Compound unique index: `{ userId: 1, problemId: 1 }`
  - Endpoints in `problemNotesController.js`:
    - `GET /problem/:id/notes`: Retrieves user note for problem or returns `{ content: "" }` if none exists.
    - `PUT /problem/:id/notes`: Upserts note (`findOneAndUpdate` with `upsert: true, new: true`).
  - Frontend UX:
    - On `ProblemPage.jsx` mount, fetch `GET /problem/:id/notes`.
    - Provide debounced auto-save (1.5s after typing) and a manual "Save Notes" button.
    - Status indicator: "Saved", "Saving...", "Unsaved changes".

- **D-02 (Socket.IO Real-Time Architecture):**
  - Install `socket.io` in `BackEnd/` and `socket.io-client` in `FrontEnd/`.
  - In `BackEnd/src/index.js`, bind `http.createServer(app)` and attach `Server` from `socket.io`.
  - CORS configuration matching frontend origin (`http://localhost:5173`) with credentials.
  - Problem rooms: clients join `room:problem_${problemId}` on tab open and leave on unmount.
  - Real-time events:
    - `new_post`: Broadcast to `room:problem_${problemId}` when a post is created.
    - `new_comment`: Broadcast to `room:problem_${problemId}` when a comment is added to a post.
    - `vote_updated`: Broadcast updated like/dislike counts for posts and comments.

- **D-03 (Discussion Data Modeling & Voting):**
  - Model `DiscussionPost` in `BackEnd/src/models/discussionPost.js`:
    - `problemId`: `ObjectId` (ref: 'problem', required, indexed)
    - `author`: `ObjectId` (ref: 'user', required, populated with username, avatar, firstName)
    - `title`: String (required, minLength: 3, maxLength: 150)
    - `content`: String (required, markdown content)
    - `likes`: `[{ type: ObjectId, ref: 'user' }]`
    - `dislikes`: `[{ type: ObjectId, ref: 'user' }]`
    - `commentCount`: Number (default: 0)
    - Timestamps (`createdAt`, `updatedAt`)
  - Model `DiscussionComment` in `BackEnd/src/models/discussionComment.js`:
    - `postId`: `ObjectId` (ref: 'DiscussionPost', required, indexed)
    - `author`: `ObjectId` (ref: 'user', required, populated)
    - `content`: String (required, maxLength: 2000)
    - `likes`: `[{ type: ObjectId, ref: 'user' }]`
    - `dislikes`: `[{ type: ObjectId, ref: 'user' }]`
    - Timestamps (`createdAt`)
  - Voting toggle logic:
    - If user has already liked and clicks like again -> removes like (toggle off).
    - If user has disliked and clicks like -> removes dislike and adds like.
    - Same symmetry for dislike.

- **D-04 (Notion-Style Live Markdown Editor in Frontend):**
  - Component `ProblemDiscussions.jsx` mounted inside `ProblemPage.jsx` as a first-class tab.
  - Editor features:
    - Write / Preview tab toggle (or side-by-side on wide screens).
    - Quick Markdown formatting toolbar: Bold (`**`), Italic (`*`), Inline Code (`` ` ``), Code Block (`` ``` ``), Header (`###`), List (`- `), Quote (`> `).
    - Live Markdown preview rendered using `react-markdown` + `remark-gfm` with syntax highlighting styling matching CodeBramha theme.
  - Post feed with sorting (Recent, Most Upvoted).
  - Single-level comments expansion accordion with instant comment input and real-time updates.

## Scope Fences
- Phase 9 is focused on Notes and Discussions.
- XP awards for discussion participation are deferred to Phase 10 gamification.
