import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { compareFunctionOutput, extractFunctionResult } from '../src/utils/judge/functionHarness.js';
import { PythonGenerator } from '../src/utils/judge/python.js';
import { JavaScriptGenerator } from '../src/utils/judge/javascript.js';
import { createProblem } from '../src/Controllers/problemControll.js';
import { Problem } from '../src/models/problem.js';

describe('Function Problems Phase 3 (Checkers, Class-Design, Auto-Compute Outputs)', () => {
  let mockServer;
  let serverPort;
  const origCreate = Problem.create;

  before(async () => {
    mockServer = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        const parsed = body ? JSON.parse(body) : {};
        const match = (parsed.code || '').match(/@@KUNAI:([a-f0-9]+)@@/);
        const nonce = match ? match[1] : '';
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            verdict: 'accepted',
            tests: (parsed.tests || []).map(() => ({
              verdict: 'accepted',
              output: `@@KUNAI:${nonce}@@[0,1]\n`,
              exit_code: 0,
              time: '0.01',
            })),
          })
        );
      });
    });

    await new Promise((resolve) => {
      mockServer.listen(0, '127.0.0.1', () => {
        serverPort = mockServer.address().port;
        process.env.ONLINECOMPILER_BASE_URL = `http://127.0.0.1:${serverPort}`;
        process.env.ONLINECOMPILER_API_KEY = 'phase3-test-key';
        resolve();
      });
    });
  });

  after(async () => {
    Problem.create = origCreate;
    await new Promise((resolve) => mockServer.close(resolve));
  });

  it('evaluates custom checker safely in sandboxed vm', () => {
    const cfg = {
      mode: 'checker',
      checkerCode: '(input, expected, actual) => Array.isArray(actual) && actual.length === 2 && input.nums[actual[0]] + input.nums[actual[1]] === input.target',
    };
    const input = { nums: [2, 7, 11, 15], target: 9 };
    assert.equal(compareFunctionOutput([1, 0], [0, 1], cfg, input).matches, true);
    assert.equal(compareFunctionOutput([0, 2], [0, 1], cfg, input).matches, false);
  });

  it('executes class-design operations list in Python and JavaScript', () => {
    const spec = {
      signature: {
        className: 'MinStack',
        isClass: true,
        params: [],
        methods: [
          { name: 'push', params: [{ name: 'val', type: 'int' }], returns: 'void' },
          { name: 'getMin', params: [], returns: 'int' },
        ],
      },
    };
    const nonce = 'cls1234';
    const input = { operations: ['MinStack', 'push', 'push', 'getMin'], args: [[], [5], [2], []] };

    const pyCode = `
class MinStack:
    def __init__(self):
        self.s = []
    def push(self, val: int) -> None:
        self.s.append(val)
    def getMin(self) -> int:
        return min(self.s)
`;
    const pyCmd = process.platform === 'win32' && fs.existsSync('C:\\Users\\khasi\\AppData\\Local\\Programs\\Python\\Python313\\python.exe')
      ? 'C:\\Users\\khasi\\AppData\\Local\\Programs\\Python\\Python313\\python.exe'
      : 'python3';
    const pyRes = spawnSync(pyCmd, ['-c', PythonGenerator.buildSource(spec, pyCode, nonce)], {
      input: JSON.stringify(input),
      encoding: 'utf8',
    });
    assert.equal(pyRes.status, 0, pyRes.stderr);
    assert.deepEqual(extractFunctionResult(pyRes.stdout, nonce).actualOutput, [null, null, null, 2]);

    const jsCode = `
class MinStack {
  constructor() { this.s = []; }
  push(val) { this.s.push(val); }
  getMin() { return Math.min(...this.s); }
}
`;
    const jsRes = spawnSync('node', ['-e', JavaScriptGenerator.buildSource(spec, jsCode, nonce)], {
      input: JSON.stringify(input),
      encoding: 'utf8',
    });
    assert.equal(jsRes.status, 0, jsRes.stderr);
    assert.deepEqual(extractFunctionResult(jsRes.stdout, nonce).actualOutput, [null, null, null, 2]);
  });

  it('auto-computes missing expected outputs from referenceCode on createProblem', async () => {
    let savedDoc = null;
    Problem.create = async (doc) => {
      savedDoc = doc;
      return { _id: 'auto-1', ...doc };
    };

    const req = {
      result: { _id: 'admin-1', role: 'admin' },
      body: {
        title: 'Two Sum Auto',
        description: 'Auto output compute test',
        difficulty: 'easy',
        tags: ['arrays'],
        kind: 'function',
        signature: {
          className: 'Solution',
          functionName: 'twoSum',
          params: [{ name: 'nums', type: 'int[]' }, { name: 'target', type: 'int' }],
          returns: 'int[]',
        },
        visibleTestCases: [{ input: { nums: [2, 7], target: 9 }, output: '', explaination: '' }],
        hiddenTestCases: [{ input: { nums: [3, 3], target: 6 }, output: '' }],
        startCode: [],
        referenceCode: [{ language: 'python', completeCode: 'class Solution:\n    def twoSum(self, nums, target): return [0, 1]' }],
      },
    };
    const res = {
      statusCode: 200,
      data: null,
      status(c) { this.statusCode = c; return this; },
      json(d) { this.data = d; return this; },
    };

    await createProblem(req, res);
    assert.equal(res.statusCode, 201);
    assert.deepEqual(savedDoc.visibleTestCases[0].output, [0, 1]);
    assert.deepEqual(savedDoc.hiddenTestCases[0].output, [0, 1]);
    assert.equal(savedDoc.startCode.length, 4);
  });
});
