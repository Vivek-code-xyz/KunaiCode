import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  judgeBatchSubmission,
  executeCodeSubmission,
  judgeSubmission,
  getJudgeUsage,
} from '../src/utils/judgeClient.js';

describe('judgeClient (OnlineCompiler.io Adapter)', () => {
  let mockServer;
  let serverPort;
  let lastRequest = null;
  let mockResponseStatus = 200;
  let mockResponseHandler = null;

  before(async () => {
    mockServer = http.createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        lastRequest = {
          url: req.url,
          method: req.method,
          headers: req.headers,
          body: body ? JSON.parse(body) : null,
        };

        const payload = mockResponseHandler
          ? mockResponseHandler(lastRequest)
          : {};

        res.writeHead(mockResponseStatus, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(payload));
      });
    });

    await new Promise((resolve) => {
      mockServer.listen(0, '127.0.0.1', () => {
        serverPort = mockServer.address().port;
        process.env.ONLINECOMPILER_BASE_URL = `http://127.0.0.1:${serverPort}`;
        process.env.ONLINECOMPILER_API_KEY = 'test-onlinecompiler-key-12345';
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => mockServer.close(resolve));
  });

  it('judgeBatchSubmission sends authenticated POST request to /api/run-tests/ for stdio', async () => {
    mockResponseStatus = 200;
    mockResponseHandler = () => ({
      verdict: 'accepted',
      tests: [
        { verdict: 'accepted', time: '0.020', exit_code: 0, output: '3\n', error: '' },
        { verdict: 'accepted', time: '0.020', exit_code: 0, output: '5\n', error: '' },
      ],
    });

    const result = await judgeBatchSubmission({
      language: 'python',
      code: 'print(sum(map(int, input().split())))',
      testCases: [
        { input: '1 2', expectedOutput: '3' },
        { input: '2 3', expectedOutput: '5' },
      ],
      options: { stopOnFirstFailure: true },
    });

    assert.equal(lastRequest.url, '/api/run-tests/');
    assert.equal(lastRequest.method, 'POST');
    assert.equal(lastRequest.headers.authorization, 'test-onlinecompiler-key-12345');
    assert.equal(lastRequest.body.compiler, 'python-3.14');
    assert.equal(lastRequest.body.tests.length, 2);

    assert.equal(result.status, 'Accepted');
    assert.equal(result.summary.passed, 2);
    assert.equal(result.testCases.length, 2);
  });

  it('judgeBatchSubmission supports function problems with nonce extraction and stdout isolation', async () => {
    mockResponseStatus = 200;
    mockResponseHandler = (req) => {
      const match = req.body.code.match(/@@KUNAI:([a-f0-9]+)@@/);
      const nonce = match ? match[1] : '';
      return {
        verdict: 'accepted',
        tests: [
          {
            verdict: 'accepted',
            time: '0.015',
            exit_code: 0,
            output: `debug log\n@@KUNAI:${nonce}@@[0,1]\n`,
            error: '',
          },
        ],
      };
    };

    const result = await judgeBatchSubmission({
      language: 'python',
      code: 'class Solution:\n    def twoSum(self, nums, target):\n        print("debug log")\n        return [0, 1]',
      kind: 'function',
      signature: {
        className: 'Solution',
        functionName: 'twoSum',
        params: [
          { name: 'nums', type: 'int[]' },
          { name: 'target', type: 'int' },
        ],
        returns: 'int[]',
      },
      testCases: [{ input: { nums: [2, 7], target: 9 }, expectedOutput: [0, 1] }],
      options: { stopOnFirstFailure: true },
    });

    assert.equal(result.status, 'Accepted');
    assert.equal(result.summary.passed, 1);
    assert.deepEqual(result.testCases[0].actualOutput, [0, 1]);
    assert.equal(result.testCases[0].stdout, 'debug log');
  });

  it('executeCodeSubmission sends authenticated POST request to /api/run-code-sync/', async () => {
    mockResponseStatus = 200;
    mockResponseHandler = () => ({
      status: 'success',
      output: 'Hello World\n',
      error: '',
      exit_code: 0,
      time: '0.025',
    });

    const result = await executeCodeSubmission({
      language: 'javascript',
      code: 'console.log("Hello World");',
      stdin: '',
      timeLimitMs: 3000,
      memoryLimitMb: 128,
    });

    assert.equal(lastRequest.url, '/api/run-code-sync/');
    assert.equal(lastRequest.method, 'POST');
    assert.equal(lastRequest.headers.authorization, 'test-onlinecompiler-key-12345');
    assert.equal(lastRequest.body.compiler, 'nodejs-24');
    assert.equal(lastRequest.body.time_limit, 3);
    assert.equal(lastRequest.body.memory_limit, 128);

    assert.equal(result.status, 'Accepted');
    assert.equal(result.stdout, 'Hello World\n');
  });

  it('getJudgeUsage fetches used, remaining, and limit from /api/usage/', async () => {
    mockResponseStatus = 200;
    mockResponseHandler = () => ({
      used: 1250,
      remaining: 98750,
      limit: 100000,
    });

    const usage = await getJudgeUsage();
    assert.equal(lastRequest.url, '/api/usage/');
    assert.equal(usage.status, 'healthy');
    assert.equal(usage.provider, 'onlinecompiler.io');
    assert.equal(usage.quota.used, 1250);
    assert.equal(usage.quota.remaining, 98750);
    assert.equal(usage.quota.limit, 100000);
  });

  it('judgeSubmission legacy adapter translates single test into expected legacy format', async () => {
    mockResponseStatus = 200;
    mockResponseHandler = () => ({
      verdict: 'accepted',
      tests: [{ verdict: 'accepted', time: '0.035', exit_code: 0, output: '42\n', error: '' }],
    });

    const result = await judgeSubmission({
      language: 'cpp',
      completeCode: 'int main() { cout << 42; return 0; }',
      input: '',
      expectedOutput: '42',
    });

    assert.equal(result.status, 'Accepted');
    assert.equal(result.output, '42\n');
    assert.equal(result.error, '');
    assert.equal(result.cpu_time, 35);
    assert.equal(result.memory, 0);
  });

  it('handles server HTTP 500 error gracefully without throwing', async () => {
    mockResponseStatus = 500;
    mockResponseHandler = () => ({
      error: 'Internal Sandbox Failure',
      message: 'Remote runner unavailable',
    });

    const result = await judgeBatchSubmission({
      language: 'python',
      code: 'print(1)',
      testCases: [{ input: '', expectedOutput: '1' }],
    });

    assert.equal(result.status, 'System Error');
    assert.ok(result.message.includes('Remote runner unavailable'));
  });

  it('handles connection refused error gracefully', async () => {
    process.env.ONLINECOMPILER_BASE_URL = 'http://127.0.0.1:1';

    const result = await judgeBatchSubmission({
      language: 'python',
      code: 'print(1)',
      testCases: [{ input: '', expectedOutput: '1' }],
    });

    assert.equal(result.status, 'System Error');
    assert.ok(result.message.length > 0);

    process.env.ONLINECOMPILER_BASE_URL = `http://127.0.0.1:${serverPort}`;
  });
});
