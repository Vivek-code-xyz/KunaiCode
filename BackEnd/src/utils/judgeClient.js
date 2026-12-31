import axios from 'axios';
import { CppGenerator } from './judge/cpp.js';
import { PythonGenerator } from './judge/python.js';
import { JavaGenerator } from './judge/java.js';
import { JavaScriptGenerator } from './judge/javascript.js';
import {
  generateNonce,
  extractFunctionResult,
  compareFunctionOutput,
} from './judge/functionHarness.js';
import { compareOutput } from './judge/normalise.js';

const getBaseUrl = () =>
  (process.env.ONLINECOMPILER_BASE_URL || 'https://api.onlinecompiler.io').replace(/\/$/, '');

const getApiKey = () => process.env.ONLINECOMPILER_API_KEY || '';

const getMonthlyLimit = () =>
  parseInt(process.env.ONLINECOMPILER_MONTHLY_LIMIT || '100000', 10);

const COMPILER_MAP = {
  python: process.env.ONLINECOMPILER_PYTHON || 'python-3.14',
  cpp: process.env.ONLINECOMPILER_CPP || 'g++-15',
  java: process.env.ONLINECOMPILER_JAVA || 'openjdk-25',
  javascript: process.env.ONLINECOMPILER_JS || 'nodejs-24',
};

const FUNCTION_GENERATORS = {
  python: PythonGenerator,
  cpp: CppGenerator,
  java: JavaGenerator,
  javascript: JavaScriptGenerator,
};

let sessionRequestsUsed = 0;

function getHeaders() {
  const apiKey = getApiKey();
  return {
    Authorization: apiKey,
    'Content-Type': 'application/json',
  };
}

function resolveCompiler(language) {
  const key = String(language || '').toLowerCase();
  const mapped = COMPILER_MAP[key];
  if (!mapped) {
    throw new Error(`Unsupported language: ${language}`);
  }
  return mapped;
}

function mapVerdict(rawVerdict, exitCode, errorStr) {
  const v = String(rawVerdict || '').toLowerCase();
  if (v.includes('compil')) return 'Compile Error';
  if (v.includes('time_limit') || v.includes('timeout') || v === 'tle') return 'Time Limit Exceeded';
  if (v.includes('memory_limit') || v === 'mle') return 'Memory Limit Exceeded';
  if (v.includes('runtime') || (typeof exitCode === 'number' && exitCode !== 0)) return 'Runtime Error';
  if (errorStr && /compilation failed|syntaxerror|error:/i.test(errorStr) && exitCode !== 0) {
    return 'Runtime Error';
  }
  return null;
}

/**
 * Execute a batch of test cases via OnlineCompiler.io /api/run-tests/
 * Single HTTP request compiles once and runs all tests in an isolated sandbox.
 */
export async function judgeBatchSubmission({
  language,
  code,
  testCases,
  options = {},
  kind = 'stdio',
  signature = null,
  compare = { mode: 'exact' },
}) {
  const compiler = resolveCompiler(language);
  const langKey = String(language || '').toLowerCase();
  const isFunction = kind === 'function';
  const stopOnFirstFailure = options.stopOnFirstFailure !== false;

  // OnlineCompiler.io /api/run-tests/ truncates results beyond 4 tests per batch
  const MAX_TESTS_PER_BATCH = 4;
  if (Array.isArray(testCases) && testCases.length > MAX_TESTS_PER_BATCH) {
    let totalPassed = 0;
    let totalTime = 0;
    let overallStatus = 'Accepted';
    const allResults = [];

    for (let offset = 0; offset < testCases.length; offset += MAX_TESTS_PER_BATCH) {
      const chunk = testCases.slice(offset, offset + MAX_TESTS_PER_BATCH);
      let chunkRes = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        chunkRes = await judgeBatchSubmission({
          language,
          code,
          testCases: chunk,
          options,
          kind,
          signature,
          compare,
        });
        if (chunkRes.status === 'System Error' && /429|rate limit/i.test(chunkRes.message || '')) {
          await new Promise((r) => setTimeout(r, 2500 * attempt));
          continue;
        }
        break;
      }

      if (chunkRes.status === 'Compile Error') {
        return {
          ...chunkRes,
          summary: { passed: 0, total: testCases.length, executionTimeMs: totalTime + (chunkRes.summary?.executionTimeMs || 0) },
        };
      }

      totalPassed += chunkRes.summary?.passed || 0;
      totalTime += chunkRes.summary?.executionTimeMs || 0;
      for (const r of chunkRes.testCases || []) {
        allResults.push({ ...r, index: offset + r.index });
      }

      if (chunkRes.status !== 'Accepted') {
        overallStatus = chunkRes.status;
        if (stopOnFirstFailure) {
          return {
            status: overallStatus,
            language: langKey,
            compileOutput: chunkRes.compileOutput || '',
            ...(chunkRes.message ? { message: chunkRes.message } : {}),
            summary: { passed: totalPassed, total: testCases.length, executionTimeMs: totalTime },
            testCases: allResults,
          };
        }
      }
    }

    return {
      status: overallStatus,
      language: langKey,
      compileOutput: '',
      summary: { passed: totalPassed, total: testCases.length, executionTimeMs: totalTime },
      testCases: allResults,
    };
  }

  let sourceToRun = code;
  let nonce = null;
  let generator = null;

  if (isFunction) {
    generator = FUNCTION_GENERATORS[langKey];
    if (!generator) {
      return {
        status: 'System Error',
        message: `Language '${language}' is not supported for function problems yet.`,
        summary: { passed: 0, total: testCases?.length || 0, executionTimeMs: 0 },
        testCases: [],
      };
    }

    const validation = generator.validateCode(code);
    if (!validation.valid) {
      return {
        status: 'Compile Error',
        language: langKey,
        compileOutput: validation.error,
        summary: { passed: 0, total: testCases?.length || 0, executionTimeMs: 0 },
        testCases: [],
      };
    }

    nonce = generateNonce();
    sourceToRun = generator.buildSource({ signature, compare }, code, nonce);
  }

  try {
    const apiKey = getApiKey();
    if (!apiKey) {
      return {
        status: 'System Error',
        message: 'ONLINECOMPILER_API_KEY is not configured on the server.',
        summary: { passed: 0, total: testCases?.length || 0, executionTimeMs: 0 },
        testCases: [],
      };
    }

    // Never send expected outputs to external sandbox; compare locally
    const payloadTests = (testCases || []).map((tc) => ({
      input: isFunction
        ? typeof tc.input === 'string'
          ? tc.input
          : JSON.stringify(tc.input ?? {})
        : typeof tc.input === 'string'
          ? tc.input
          : JSON.stringify(tc.input ?? ''),
      expected_output: '',
      hidden: false,
    }));

    const url = `${getBaseUrl()}/api/run-tests/`;
    const timeout = options.timeoutMs || 35000;

    sessionRequestsUsed += 1;
    const { data } = await axios.post(
      url,
      {
        compiler,
        code: sourceToRun,
        tests: payloadTests,
      },
      {
        headers: getHeaders(),
        timeout,
      }
    );

    const topVerdict = String(data?.verdict || '').toLowerCase();
    if (topVerdict.includes('compil')) {
      const rawErr = data?.error || data?.compile_error || data?.tests?.[0]?.error || 'Compile Error';
      const compileOutput =
        isFunction && generator?.remapCompileErrors
          ? generator.remapCompileErrors(rawErr)
          : rawErr;

      return {
        status: 'Compile Error',
        language: langKey,
        compileOutput,
        summary: { passed: 0, total: testCases.length, executionTimeMs: 0 },
        testCases: [],
      };
    }

    const remoteTests = Array.isArray(data?.tests) ? data.tests : [];
    let passedCount = 0;
    let totalTimeMs = 0;
    let finalStatus = 'Accepted';
    const results = [];

    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];
      const remote = remoteTests[i] || {};
      const execTimeMs = remote.time ? Math.round(parseFloat(remote.time) * 1000) : 0;
      totalTimeMs += execTimeMs;

      const rawStdout = remote.output ?? '';
      const rawStderr = remote.error ?? '';
      const exitCode = remote.exit_code ?? 0;

      let tcStatus = 'Accepted';
      let actualOutput = rawStdout;
      let userStdout = '';
      let errorMsg = undefined;

      const mappedErrVerdict = mapVerdict(remote.verdict, exitCode, rawStderr);
      if (mappedErrVerdict === 'Compile Error') {
        const compileOutput =
          isFunction && generator?.remapCompileErrors
            ? generator.remapCompileErrors(rawStderr || 'Compile Error')
            : rawStderr || 'Compile Error';
        return {
          status: 'Compile Error',
          language: langKey,
          compileOutput,
          summary: { passed: 0, total: testCases.length, executionTimeMs: totalTimeMs },
          testCases: [],
        };
      }

      if (mappedErrVerdict) {
        tcStatus = mappedErrVerdict;
        errorMsg =
          isFunction && generator?.remapCompileErrors
            ? generator.remapCompileErrors(rawStderr.trim())
            : rawStderr.trim();
      } else if (isFunction) {
        const extraction = extractFunctionResult(rawStdout, nonce);
        userStdout = extraction.stdout;

        if (!extraction.markerFound) {
          tcStatus = 'Runtime Error';
          errorMsg = extraction.error || 'No result returned from function';
          actualOutput = '';
        } else {
          actualOutput = extraction.actualOutput;
          const cmp = compareFunctionOutput(extraction.actualOutput, tc.expectedOutput, compare, tc.input);
          if (cmp.matches) {
            tcStatus = 'Accepted';
            passedCount++;
          } else {
            tcStatus = 'Wrong Answer';
          }
        }
      } else {
        const cmp = compareOutput(rawStdout, tc.expectedOutput);
        if (cmp.matches) {
          tcStatus = 'Accepted';
          passedCount++;
        } else {
          tcStatus = 'Wrong Answer';
        }
      }

      results.push({
        index: i,
        status: tcStatus,
        executionTimeMs: execTimeMs,
        actualOutput,
        expectedOutput: tc.expectedOutput,
        ...(userStdout ? { stdout: userStdout } : {}),
        ...(errorMsg ? { error: errorMsg } : {}),
      });

      if (tcStatus !== 'Accepted') {
        finalStatus = tcStatus;
        if (stopOnFirstFailure) {
          break;
        }
      }
    }

    return {
      status: finalStatus,
      language: langKey,
      compileOutput: '',
      summary: {
        passed: passedCount,
        total: testCases.length,
        executionTimeMs: totalTimeMs,
      },
      testCases: results,
    };
  } catch (error) {
    console.error('OnlineCompiler Batch Error:', error.message);
    const serverMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.response?.data?.detail ||
      error.message;
    return {
      status: 'System Error',
      message: serverMessage,
      summary: { passed: 0, total: testCases?.length || 0, executionTimeMs: 0 },
      testCases: [],
    };
  }
}

/**
 * Execute a single snippet via OnlineCompiler.io /api/run-code-sync/
 */
export async function executeCodeSubmission({
  language,
  code,
  stdin = '',
  timeLimitMs,
  memoryLimitMb,
}) {
  try {
    const compiler = resolveCompiler(language);
    const url = `${getBaseUrl()}/api/run-code-sync/`;
    sessionRequestsUsed += 1;

    const { data } = await axios.post(
      url,
      {
        compiler,
        code,
        input: stdin,
        ...(timeLimitMs ? { time_limit: Math.max(1, Math.min(30, Math.ceil(timeLimitMs / 1000))) } : {}),
        ...(memoryLimitMb ? { memory_limit: Math.max(16, Math.min(512, memoryLimitMb)) } : {}),
      },
      {
        headers: getHeaders(),
        timeout: 35000,
      }
    );

    const execTimeMs = data?.time ? Math.round(parseFloat(data.time) * 1000) : 0;
    const mapped = mapVerdict(data?.status, data?.exit_code, data?.error);

    return {
      status: mapped || 'Accepted',
      stdout: data?.output || '',
      stderr: data?.error || '',
      compileOutput: mapped === 'Compile Error' ? data?.error || '' : '',
      executionTimeMs: execTimeMs,
    };
  } catch (error) {
    console.error('OnlineCompiler Execute Error:', error.message);
    return {
      status: 'System Error',
      stdout: '',
      stderr: error.response?.data?.message || error.message,
      compileOutput: '',
      executionTimeMs: 0,
    };
  }
}

/**
 * Query OnlineCompiler.io /api/usage/ to retrieve live quota (used & remaining).
 */
export async function getJudgeUsage() {
  const baseUrl = getBaseUrl();
  const apiKey = getApiKey();
  const monthlyLimit = getMonthlyLimit();
  const start = Date.now();

  if (!apiKey) {
    return {
      status: 'offline',
      latencyMs: 0,
      provider: 'onlinecompiler.io',
      error: 'ONLINECOMPILER_API_KEY not configured',
      quota: {
        used: sessionRequestsUsed,
        remaining: Math.max(0, monthlyLimit - sessionRequestsUsed),
        limit: monthlyLimit,
        sessionRequests: sessionRequestsUsed,
      },
    };
  }

  try {
    const { data } = await axios.get(`${baseUrl}/api/usage/`, {
      headers: getHeaders(),
      timeout: 4000,
    });

    const latencyMs = Date.now() - start;

    // Normalize common usage response shapes
    const limit =
      data?.limit ??
      data?.monthly_limit ??
      data?.max_requests ??
      data?.allowance ??
      monthlyLimit;

    const used =
      data?.used ??
      data?.requests_used ??
      data?.submissions_used ??
      data?.count ??
      (typeof data?.remaining === 'number' ? Math.max(0, limit - data.remaining) : sessionRequestsUsed);

    const remaining =
      data?.remaining ??
      data?.requests_remaining ??
      data?.submissions_remaining ??
      Math.max(0, limit - used);

    return {
      status: 'healthy',
      latencyMs,
      provider: 'onlinecompiler.io',
      quota: {
        used: Number(used) || 0,
        remaining: Number(remaining) || 0,
        limit: Number(limit) || monthlyLimit,
        sessionRequests: sessionRequestsUsed,
      },
    };
  } catch (error) {
    const latencyMs = Date.now() - start;
    return {
      status: error.response?.status === 401 ? 'degraded' : 'offline',
      latencyMs,
      provider: 'onlinecompiler.io',
      error: error.response?.data?.message || error.message,
      quota: {
        used: sessionRequestsUsed,
        remaining: Math.max(0, monthlyLimit - sessionRequestsUsed),
        limit: monthlyLimit,
        sessionRequests: sessionRequestsUsed,
      },
    };
  }
}

export async function judgeSubmission({ language, completeCode, input = '', expectedOutput = '' }) {
  const batchResult = await judgeBatchSubmission({
    language,
    code: completeCode,
    testCases: [{ input, expectedOutput }],
    options: { stopOnFirstFailure: true },
  });

  const firstTest = batchResult.testCases?.[0] || {};
  return {
    status: batchResult.status,
    output: firstTest.actualOutput || '',
    error: batchResult.compileOutput || firstTest.error || batchResult.message || '',
    cpu_time: batchResult.summary?.executionTimeMs || 0,
    memory: 0,
  };
}
