# Phase 2 Context: Core Service Architecture & Authentication

**Phase Goal:** Build the independent Node.js service scaffolding with timing-safe Bearer authentication, request validation, structured error handling, and health check.

## Input Documents
- [PROJECT.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/PROJECT.md)
- [REQUIREMENTS.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/REQUIREMENTS.md)
- [ROADMAP.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/ROADMAP.md)
- [SPECIFICATION.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/SPECIFICATION.md)
- [THREAT_MODEL.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/THREAT_MODEL.md)

## Decisions
- **D-01 (Express App Factory):** Decouple `app.js` (middleware, routes, error handlers) from `index.js` (`app.listen()`). This allows in-process testing without port collisions.
- **D-02 (Timing-Safe Auth):** Use Node.js built-in `crypto.timingSafeEqual` hashing secrets with SHA-256 to protect against timing attacks.
- **D-03 (Correlation IDs):** Attach `x-request-id` to every request for audit trail without logging code or API keys.
- **D-04 (Validation):** Strict schema validation rejecting unsupported languages, oversized payloads (>64KB code, >64KB stdin, >100 test cases), or clamped limits.
- **D-05 (Backward Compatibility Route):** Keep a legacy adapter on `/judge` mapping to the new engine during the transition phase, ensuring no breaking changes for existing components.

## Scope Fences
- Phase 2 focuses strictly on service foundation, auth, validation, and routing. Actual container execution takes place in Phase 3. In Phase 2, `/v1/execute` and `/v1/judge` return structured mock/stub responses to satisfy contract tests.
