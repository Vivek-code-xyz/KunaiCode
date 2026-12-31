# API Specification: Independent Judge Service (v1)

**Version:** 1.0.0  
**Phase:** 01-discovery-and-specification-alignment  
**Date:** 2026-10-14  
**Status:** Approved  

---

## 1. Overview

The Independent Judge Service provides a versioned, hardened HTTP API for single-program execution and batch judging of untrusted user submissions across four supported languages: C++ (`cpp`), Java (`java`), Python (`python`), and JavaScript (`javascript`).

All `/v1/*` execution endpoints require server-to-server Bearer authentication:
```http
Authorization: Bearer <JUDGE_API_KEY>
```

---

## 2. OpenAPI 3.0 Specification (YAML)

```yaml
openapi: 3.0.3
info:
  title: Independent Judge Service API
  version: 1.0.0
  description: Secure, sandboxed code execution and automated judging service.
servers:
  - url: http://localhost:5055
    description: Local development / internal cluster endpoint

paths:
  /health:
    get:
      summary: Health & Liveness Probe
      description: Returns service liveness without disclosing sensitive environment or internal paths.
      responses:
        '200':
          description: Service is healthy
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/HealthResponse'

  /v1/execute:
    post:
      summary: Single Code Execution
      description: Compiles and runs a code snippet against a single stdin string inside an isolated sandbox.
      security:
        - BearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ExecuteRequest'
      responses:
        '200':
          description: Execution completed
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ExecuteResponse'
        '400':
          $ref: '#/components/responses/BadRequestError'
        '401':
          $ref: '#/components/responses/UnauthorizedError'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /v1/judge:
    post:
      summary: Batch Judging
      description: Compiles code once and runs it against a batch of test cases inside clean ephemeral processes.
      security:
        - BearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/JudgeBatchRequest'
      responses:
        '200':
          description: Judging completed
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/JudgeBatchResponse'
        '400':
          $ref: '#/components/responses/BadRequestError'
        '401':
          $ref: '#/components/responses/UnauthorizedError'
        '500':
          $ref: '#/components/responses/InternalServerError'

components:
  securitySchemes:
    BearerAuth:
      type: http
      scheme: bearer
      bearerFormat: SecretToken

  schemas:
    LanguageEnum:
      type: string
      enum: [cpp, java, python, javascript]

    VerdictEnum:
      type: string
      enum:
        - Accepted
        - Wrong Answer
        - Compile Error
        - Runtime Error
        - Time Limit Exceeded
        - Memory Limit Exceeded
        - Output Limit Exceeded
        - System Error

    ExecuteStatusEnum:
      type: string
      enum:
        - SUCCESS
        - COMPILE_ERROR
        - RUNTIME_ERROR
        - TIME_LIMIT_EXCEEDED
        - MEMORY_LIMIT_EXCEEDED
        - OUTPUT_LIMIT_EXCEEDED
        - SYSTEM_ERROR

    HealthResponse:
      type: object
      required:
        - status
        - timestamp
      properties:
        status:
          type: string
          example: "ok"
        timestamp:
          type: string
          format: date-time
        version:
          type: string
          example: "1.0.0"

    ExecuteRequest:
      type: object
      required:
        - language
        - code
      properties:
        language:
          $ref: '#/components/schemas/LanguageEnum'
        code:
          type: string
          maxLength: 65536
          description: Source code string (max 64 KB).
        stdin:
          type: string
          maxLength: 65536
          default: ""
          description: Standard input string (max 64 KB).
        timeLimitMs:
          type: integer
          minimum: 500
          maximum: 10000
          default: 5000
        memoryLimitMb:
          type: integer
          minimum: 64
          maximum: 512
          default: 256

    ExecuteResponse:
      type: object
      required:
        - status
        - language
        - stdout
        - stderr
        - exitCode
        - executionTimeMs
      properties:
        status:
          $ref: '#/components/schemas/ExecuteStatusEnum'
        language:
          $ref: '#/components/schemas/LanguageEnum'
        stdout:
          type: string
        stderr:
          type: string
        exitCode:
          type: integer
        executionTimeMs:
          type: integer

    TestCaseInput:
      type: object
      required:
        - input
        - expectedOutput
      properties:
        input:
          type: string
          maxLength: 65536
        expectedOutput:
          type: string
          maxLength: 65536

    JudgeBatchOptions:
      type: object
      properties:
        stopOnFirstFailure:
          type: boolean
          default: true
        timeLimitMs:
          type: integer
          minimum: 500
          maximum: 10000
          default: 2000
        memoryLimitMb:
          type: integer
          minimum: 64
          maximum: 512
          default: 256

    JudgeBatchRequest:
      type: object
      required:
        - language
        - code
        - testCases
      properties:
        language:
          $ref: '#/components/schemas/LanguageEnum'
        code:
          type: string
          maxLength: 65536
        testCases:
          type: array
          minItems: 1
          maxItems: 100
          items:
            $ref: '#/components/schemas/TestCaseInput'
        options:
          $ref: '#/components/schemas/JudgeBatchOptions'

    TestCaseResult:
      type: object
      required:
        - index
        - status
        - executionTimeMs
      properties:
        index:
          type: integer
        status:
          $ref: '#/components/schemas/VerdictEnum'
        executionTimeMs:
          type: integer
        actualOutput:
          type: string
          description: Included only when stopOnFirstFailure is triggered or requested.
        expectedOutput:
          type: string
          description: Normalized expected output for reference.
        error:
          type: string

    JudgeBatchResponse:
      type: object
      required:
        - status
        - language
        - summary
        - testCases
      properties:
        status:
          $ref: '#/components/schemas/VerdictEnum'
        language:
          $ref: '#/components/schemas/LanguageEnum'
        compileOutput:
          type: string
        summary:
          type: object
          required:
            - passed
            - total
            - executionTimeMs
          properties:
            passed:
              type: integer
            total:
              type: integer
            executionTimeMs:
              type: integer
        testCases:
          type: array
          items:
            $ref: '#/components/schemas/TestCaseResult'

  responses:
    BadRequestError:
      description: Invalid request payload or validation failed
      content:
        application/json:
          schema:
            type: object
            required:
              - status
              - error
            properties:
              status:
                type: string
                example: "System Error"
              error:
                type: string
                example: "Validation Error: Unsupported language 'rust'"

    UnauthorizedError:
      description: Missing or invalid API key
      content:
        application/json:
          schema:
            type: object
            required:
              - status
              - error
            properties:
              status:
                type: string
                example: "Unauthorized"
              error:
                type: string
                example: "Missing or invalid Authorization header"

    InternalServerError:
      description: Internal engine failure
      content:
        application/json:
          schema:
            type: object
            required:
              - status
              - error
            properties:
              status:
                type: string
                example: "System Error"
              error:
                type: string
                example: "Sandbox runtime failure"
```

---

## 3. TypeScript Interface Contracts

```typescript
export type SupportedLanguage = 'cpp' | 'java' | 'python' | 'javascript';

export type JudgeVerdict =
  | 'Accepted'
  | 'Wrong Answer'
  | 'Compile Error'
  | 'Runtime Error'
  | 'Time Limit Exceeded'
  | 'Memory Limit Exceeded'
  | 'Output Limit Exceeded'
  | 'System Error';

export type ExecuteStatus =
  | 'SUCCESS'
  | 'COMPILE_ERROR'
  | 'RUNTIME_ERROR'
  | 'TIME_LIMIT_EXCEEDED'
  | 'MEMORY_LIMIT_EXCEEDED'
  | 'OUTPUT_LIMIT_EXCEEDED'
  | 'SYSTEM_ERROR';

export interface HealthResponse {
  status: 'ok';
  timestamp: string;
  version: string;
}

export interface ExecuteRequest {
  language: SupportedLanguage;
  code: string;
  stdin?: string;
  timeLimitMs?: number;
  memoryLimitMb?: number;
}

export interface ExecuteResponse {
  status: ExecuteStatus;
  language: SupportedLanguage;
  stdout: string;
  stderr: string;
  exitCode: number;
  executionTimeMs: number;
}

export interface TestCaseInput {
  input: string;
  expectedOutput: string;
}

export interface JudgeBatchOptions {
  stopOnFirstFailure?: boolean;
  timeLimitMs?: number;
  memoryLimitMb?: number;
}

export interface JudgeBatchRequest {
  language: SupportedLanguage;
  code: string;
  testCases: TestCaseInput[];
  options?: JudgeBatchOptions;
}

export interface TestCaseResult {
  index: number;
  status: JudgeVerdict;
  executionTimeMs: number;
  actualOutput?: string;
  expectedOutput?: string;
  error?: string;
}

export interface JudgeBatchResponse {
  status: JudgeVerdict;
  language: SupportedLanguage;
  compileOutput?: string;
  summary: {
    passed: number;
    total: number;
    executionTimeMs: number;
  };
  testCases: TestCaseResult[];
}
```

---

## 4. Output Normalization Policy & Test Matrix

To mirror LeetCode output evaluation semantics, actual and expected outputs are compared under the canonical normalization function:

### 4.1 Normalization Algorithm
1. Coerce input to string (null/undefined -> `""`).
2. Convert all carriage returns (`\r\n` and `\r`) to `\n`.
3. Split the text into lines.
4. Trim right-hand trailing whitespace from each line (`line.trimEnd()`).
5. Rejoin lines with `\n`.
6. Trim leading and trailing empty lines from the full text block (`str.trim()`).
7. **Semantic Whitespace Preservation:** Whitespace between tokens within a line (e.g. `[1, 2, 3]` vs `[1,  2, 3]`) is strictly preserved.

### 4.2 Test Matrix

| Case ID | Actual Output | Expected Output | Normalized Actual | Normalized Expected | Comparison Result |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **NORM-01** | `"5\r\n"` | `"5\n"` | `"5"` | `"5"` | **Match (Accepted)** |
| **NORM-02** | `"5  \n"` | `"5\n"` | `"5"` | `"5"` | **Match (Accepted)** |
| **NORM-03** | `"\n\n5\n\n"` | `"5"` | `"5"` | `"5"` | **Match (Accepted)** |
| **NORM-04** | `"1 2 3"` | `"1  2 3"` | `"1 2 3"` | `"1  2 3"` | **Mismatch (Wrong Answer)** |
| **NORM-05** | `""` | `"\n"` | `""` | `""` | **Match (Accepted)** |
| **NORM-06** | `"True\nFalse"` | `"True\r\nFalse\r\n"` | `"True\nFalse"` | `"True\nFalse"` | **Match (Accepted)** |
