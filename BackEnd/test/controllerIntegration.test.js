import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { submitCode, runCode } from '../src/Controllers/userSubmission.js';
import { createProblem } from '../src/Controllers/problemControll.js';
import { Problem } from '../src/models/problem.js';
import { Submission } from '../src/models/submission.js';

describe('Controller Integration & Privacy (BackEnd)', () => {
  let mockServer;
  let serverPort;
  let lastJudgeRequest = null;
  let mockJudgeStatus = 200;
  let mockJudgeResponse = {};

  const originalProblemFindById = Problem.findById;
  const originalProblemCreate = Problem.create;
  const originalProblemFindByIdAndUpdate = Problem.findByIdAndUpdate;
  const originalSubmissionCreate = Submission.create;
  const originalSubmissionFindByIdAndUpdate = Submission.findByIdAndUpdate;

  before(async () => {
    mockServer = http.createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        lastJudgeRequest = {
          url: req.url,
          method: req.method,
          headers: req.headers,
          body: body ? JSON.parse(body) : null,
        };

        res.writeHead(mockJudgeStatus, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(mockJudgeResponse));
      });
    });

    await new Promise((resolve) => {
      mockServer.listen(0, '127.0.0.1', () => {
        serverPort = mockServer.address().port;
        process.env.ONLINECOMPILER_BASE_URL = `http://127.0.0.1:${serverPort}`;
        process.env.ONLINECOMPILER_API_KEY = 'controller-test-api-key';
        resolve();
      });
    });
  });

  after(async () => {
    Problem.findById = originalProblemFindById;
    Problem.create = originalProblemCreate;
    Problem.findByIdAndUpdate = originalProblemFindByIdAndUpdate;
    Submission.create = originalSubmissionCreate;
    Submission.findByIdAndUpdate = originalSubmissionFindByIdAndUpdate;

    await new Promise((resolve) => mockServer.close(resolve));
  });

  beforeEach(() => {
    lastJudgeRequest = null;
    mockJudgeStatus = 200;
    mockJudgeResponse = {};
  });

  function createMockResponse() {
    const res = {
      statusCode: 200,
      sentData: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.sentData = data;
        return this;
      },
      send(data) {
        this.sentData = data;
        return this;
      },
    };
    return res;
  }

  it('submitCode dispatches batch to /api/run-tests/ and never leaks hidden tests', async () => {
    const mockProblem = {
      _id: 'prob-100',
      difficulty: 'easy',
      hiddenTestCases: [
        { input: '1 2', output: '3' },
        { input: '10 20', output: '30' },
        { input: '100 200', output: '300' },
      ],
    };

    Problem.findById = async () => mockProblem;
    Submission.create = async (doc) => ({ _id: 'sub-200', ...doc });
    Submission.findByIdAndUpdate = async (id, update) => ({
      _id: id,
      ...update,
    });

    mockJudgeResponse = {
      verdict: 'accepted',
      tests: [
        { verdict: 'accepted', time: '0.015', exit_code: 0, output: '3\n', error: '' },
        { verdict: 'accepted', time: '0.015', exit_code: 0, output: '30\n', error: '' },
        { verdict: 'accepted', time: '0.015', exit_code: 0, output: '300\n', error: '' },
      ],
    };

    const req = {
      result: {
        _id: 'user-001',
        problemSolved: [],
        save: async () => {},
      },
      params: { id: 'prob-100' },
      body: {
        language: 'python',
        code: 'print(sum(map(int, input().split())))',
      },
    };

    const res = createMockResponse();
    await submitCode(req, res);

    assert.equal(lastJudgeRequest.url, '/api/run-tests/');
    assert.equal(lastJudgeRequest.body.tests.length, 3);
    // Expected outputs are never sent to external sandbox
    assert.equal(lastJudgeRequest.body.tests[0].expected_output, '');

    assert.equal(res.statusCode, 200);
    assert.equal(res.sentData.status, 'accepted');
    assert.equal(res.sentData.passed, 3);
    assert.equal(res.sentData.total, 3);
    assert.equal(res.sentData.verdict, 'Accepted');

    const sentKeys = Object.keys(res.sentData);
    assert.ok(!sentKeys.includes('input'));
    assert.ok(!sentKeys.includes('output'));
    assert.ok(!sentKeys.includes('expectedOutput'));
    assert.ok(!sentKeys.includes('actualOutput'));
    assert.ok(!sentKeys.includes('testCases'));
    assert.ok(!JSON.stringify(res.sentData).includes('10 20'));
    assert.ok(!JSON.stringify(res.sentData).includes('100 200'));
  });

  it('submitCode correctly processes Compile Error without leaking details', async () => {
    const mockProblem = {
      _id: 'prob-101',
      hiddenTestCases: [{ input: 'SECRET_INPUT', output: 'SECRET_OUTPUT' }],
    };

    Problem.findById = async () => mockProblem;
    Submission.create = async (doc) => ({ _id: 'sub-201', ...doc });
    Submission.findByIdAndUpdate = async (id, update) => ({
      _id: id,
      ...update,
    });

    mockJudgeResponse = {
      verdict: 'compilation_error',
      error: 'error: unknown type name "invalid_type"',
      tests: [],
    };

    const req = {
      result: { _id: 'user-001', problemSolved: [], save: async () => {} },
      params: { id: 'prob-101' },
      body: { language: 'cpp', code: 'invalid_type x;' },
    };

    const res = createMockResponse();
    await submitCode(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.sentData.status, 'error');
    assert.equal(res.sentData.verdict, 'Compile Error');
    assert.ok(res.sentData.errorMessage.includes('invalid_type'));
    assert.equal(res.sentData.passed, 0);

    assert.ok(!JSON.stringify(res.sentData).includes('SECRET_INPUT'));
    assert.ok(!JSON.stringify(res.sentData).includes('SECRET_OUTPUT'));
  });

  it('runCode dispatches visible test cases and returns expected structure', async () => {
    const mockProblem = {
      _id: 'prob-200',
      visibleTestCases: [
        { input: '1 2', output: '3', explaination: '1+2=3' },
        { input: '4 5', output: '9', explaination: '4+5=9' },
      ],
    };

    Problem.findById = async () => mockProblem;

    mockJudgeResponse = {
      verdict: 'accepted',
      tests: [
        { verdict: 'accepted', output: '3', time: '0.015', exit_code: 0, error: '' },
        { verdict: 'accepted', output: '9', time: '0.015', exit_code: 0, error: '' },
      ],
    };

    const req = {
      result: { _id: 'user-001' },
      params: { id: 'prob-200' },
      body: { language: 'python', code: 'print(sum(map(int, input().split())))' },
    };

    const res = createMockResponse();
    await runCode(req, res);

    assert.equal(lastJudgeRequest.url, '/api/run-tests/');
    assert.equal(res.statusCode, 200);
    assert.equal(res.sentData.globalError, null);
    assert.equal(res.sentData.testCases.length, 2);
    assert.equal(res.sentData.testCases[0].input, '1 2');
    assert.equal(res.sentData.testCases[0].expectedOutput, '3');
    assert.equal(res.sentData.testCases[0].actualOutput, '3');
    assert.equal(res.sentData.testCases[0].status, 'Accepted');
  });

  it('runCode returns globalError when compilation fails', async () => {
    const mockProblem = {
      _id: 'prob-201',
      visibleTestCases: [{ input: '1', output: '1', explaination: '' }],
    };

    Problem.findById = async () => mockProblem;

    mockJudgeResponse = {
      verdict: 'compilation_error',
      error: 'error: expected ";" at end of member declaration',
      tests: [],
    };

    const req = {
      result: { _id: 'user-001' },
      params: { id: 'prob-201' },
      body: { language: 'cpp', code: 'int broken(' },
    };

    const res = createMockResponse();
    await runCode(req, res);

    assert.equal(res.statusCode, 200);
    assert.ok(res.sentData.globalError.includes('expected ";"'));
    assert.deepEqual(res.sentData.testCases, []);
  });

  it('createProblem verifies reference solutions in batch and handles pass/failure', async () => {
    let createdProblemData = null;
    Problem.create = async (doc) => {
      createdProblemData = doc;
      return { _id: 'new-prob-300', ...doc };
    };

    mockJudgeResponse = {
      verdict: 'accepted',
      tests: [
        { verdict: 'accepted', output: '3', exit_code: 0 },
        { verdict: 'accepted', output: '9', exit_code: 0 },
      ],
    };

    const reqSuccess = {
      result: { _id: 'admin-001', role: 'admin' },
      body: {
        title: 'Two Sum Batch',
        description: 'Sum numbers',
        difficulty: 'easy',
        tags: 'math',
        visibleTestCases: [{ input: '1 2', output: '3', explaination: '' }],
        hiddenTestCases: [{ input: '4 5', output: '9' }],
        startCode: [{ language: 'python', completeCode: '' }],
        referenceCode: [
          { language: 'python', completeCode: 'print(sum(map(int, input().split())))' },
        ],
      },
    };

    const resSuccess = createMockResponse();
    await createProblem(reqSuccess, resSuccess);

    assert.equal(resSuccess.statusCode, 201);
    assert.equal(resSuccess.sentData.testsPassed, 2);
    assert.equal(resSuccess.sentData.totalTests, 2);
    assert.ok(createdProblemData !== null);

    // Failure case: wrong output returned
    mockJudgeResponse = {
      verdict: 'accepted',
      tests: [{ verdict: 'accepted', output: '999', exit_code: 0 }],
    };

    const resFail = createMockResponse();
    await createProblem(reqSuccess, resFail);

    assert.equal(resFail.statusCode, 400);
    assert.ok(resFail.sentData.error.includes('Reference Failed in python'));
  });

  it('createProblem sanitizes raw escaped testcases and CRLF code before judging and storing in DB', async () => {
    let createdProblemData = null;
    Problem.create = async (doc) => {
      createdProblemData = doc;
      return { _id: 'sanitized-prob-400', ...doc };
    };

    mockJudgeResponse = {
      verdict: 'accepted',
      tests: [
        { verdict: 'accepted', output: '15\n', exit_code: 0 },
        { verdict: 'accepted', output: '60\n', exit_code: 0 },
      ],
    };

    const req = {
      result: { _id: 'admin-001', role: 'admin' },
      body: {
        title: 'Multiline Input Problem',
        description: 'Read multiple lines',
        difficulty: 'medium',
        tags: 'array',
        visibleTestCases: [
          { input: '5\\n1 2 3 4 5', output: '15\\n', explaination: 'Sum is 15' },
        ],
        hiddenTestCases: [
          { input: '3\\n10 20 30', output: '60\r\n' },
        ],
        startCode: [
          { language: 'python', initialCode: '\uFEFFdef solve():\r\n    pass\r\n' },
        ],
        referenceCode: [
          { language: 'python', completeCode: 'import sys\r\nlines = sys.stdin.read().split()\r\nprint(sum(map(int, lines[1:])))\r\n' },
        ],
      },
    };

    const res = createMockResponse();
    await createProblem(req, res);

    assert.equal(res.statusCode, 201);
    assert.equal(lastJudgeRequest.body.tests[0].input, '5\n1 2 3 4 5');
    assert.equal(lastJudgeRequest.body.tests[1].input, '3\n10 20 30');
    assert.ok(!lastJudgeRequest.body.code.includes('\r'));

    assert.equal(createdProblemData.visibleTestCases[0].input, '5\n1 2 3 4 5');
    assert.equal(createdProblemData.visibleTestCases[0].output, '15');
    assert.equal(createdProblemData.hiddenTestCases[0].input, '3\n10 20 30');
    assert.equal(createdProblemData.hiddenTestCases[0].output, '60');
    assert.deepEqual(createdProblemData.tags, ['array']);
    assert.ok(!createdProblemData.startCode[0].initialCode.includes('\uFEFF'));
    assert.ok(!createdProblemData.referenceCode[0].completeCode.includes('\r'));
  });
});
