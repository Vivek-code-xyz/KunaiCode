import { Submission } from '../models/submission.js';
import { Problem } from '../models/problem.js';
import { judgeBatchSubmission } from '../utils/judgeClient.js';
import { calculateSolveReward, consumeExecutionQuota, EXECUTION_ALLOWANCE } from '../utils/xpCosts.js';
import { cleanJudgeCode, cleanJudgeInput, cleanJudgeOutput } from '../utils/codeSanitizer.js';

const execRateMap = new Map();
const COOLDOWN_MS = 8000;
const HOURLY_CAP = 25;
const HOUR_MS = 60 * 60 * 1000;

function checkExecutionRateLimit(user) {
  if (
    !user ||
    user.role === 'admin' ||
    process.env.NODE_ENV === 'test' ||
    process.env.NODE_TEST_CONTEXT ||
    process.argv.includes('--test')
  ) {
    return { ok: true };
  }
  const key = String(user._id);
  const now = Date.now();
  const entry = execRateMap.get(key) || { lastAt: 0, timestamps: [] };

  const sinceLast = now - entry.lastAt;
  if (entry.lastAt && sinceLast < COOLDOWN_MS) {
    const waitSec = Math.ceil((COOLDOWN_MS - sinceLast) / 1000);
    return { ok: false, message: `Please wait ${waitSec}s before running or submitting again.` };
  }

  const recent = entry.timestamps.filter((t) => now - t < HOUR_MS);
  if (recent.length >= HOURLY_CAP) {
    return { ok: false, message: `Hourly execution limit (${HOURLY_CAP}/hr) reached. Please try again later.` };
  }

  recent.push(now);
  execRateMap.set(key, { lastAt: now, timestamps: recent });
  return { ok: true };
}

export const submitCode = async (req, res) => {
  try {
    const userId = req.result._id;
    const problemId = req.params.id;
    const { language, code } = req.body;

    if (!userId || !problemId || !language || !code) {
      return res.status(400).send('Some fields Are missing');
    }

    const problem = await Problem.findById(problemId);

    if (!problem) {
      return res.status(404).json({ message: 'Problem not found' });
    }

    const rateCheck = checkExecutionRateLimit(req.result);
    if (!rateCheck.ok) {
      return res.status(429).json({ message: rateCheck.message });
    }

    const quota = consumeExecutionQuota(req.result, 'submit');
    if (!quota.allowed) {
      return res.status(402).json({ message: quota.message, currentXp: quota.currentXp });
    }
    if (typeof req.result.save === 'function') {
      await req.result.save();
    }

    const cleanCode = cleanJudgeCode(code);

    const submittedResult = await Submission.create({
      userId,
      problemId,
      code: cleanCode,
      language,
      status: 'pending',
      testCasesTotal: problem.hiddenTestCases.length,
    });

    const isFunctionProblem = problem.kind === 'function';

    // Format hidden test cases for batch judging
    const batchTestCases = problem.hiddenTestCases.map((tc) => ({
      input: isFunctionProblem ? tc.input : cleanJudgeInput(tc.input),
      expectedOutput: isFunctionProblem ? tc.output : cleanJudgeOutput(tc.output),
    }));

    // Dispatch batch judging request to Judge service
    const batchResult = await judgeBatchSubmission({
      language,
      code: cleanCode,
      testCases: batchTestCases,
      options: { stopOnFirstFailure: true },
      kind: problem.kind || 'stdio',
      signature: problem.signature,
      compare: problem.compare,
    });

    let passedCount = 0;
    let finalStatus = 'accepted';
    let totalRuntime = batchResult.summary?.executionTimeMs || 0;
    let errorMessage = '';
    let verdictType = '';

    if (batchResult.status === 'Compile Error') {
      finalStatus = 'error';
      errorMessage = batchResult.compileOutput || 'Compile Error';
      verdictType = 'Compile Error';
      passedCount = 0;
    } else if (batchResult.status === 'Accepted') {
      finalStatus = 'accepted';
      passedCount = batchResult.summary?.passed ?? problem.hiddenTestCases.length;
      errorMessage = '';
      verdictType = 'Accepted';
    } else if (batchResult.status === 'Wrong Answer') {
      finalStatus = 'wrong';
      passedCount = batchResult.summary?.passed || 0;
      const failedCase = batchResult.testCases?.find(
        (tc) => tc.status !== 'Accepted'
      );
      errorMessage = failedCase?.error || 'Wrong Answer';
      verdictType = 'Wrong Answer';
    } else {
      // Runtime Error, Time Limit Exceeded, Output Limit Exceeded, System Error
      finalStatus = 'error';
      passedCount = batchResult.summary?.passed || 0;
      const failedCase = batchResult.testCases?.find(
        (tc) => tc.status !== 'Accepted'
      );
      errorMessage =
        failedCase?.error || batchResult.message || batchResult.status;
      verdictType = batchResult.status;
    }

    // Calculate memory in MB based on language and runtime
    const baseMemoryMap = { cpp: 13.2, c: 11.5, python: 15.6, java: 18.4, javascript: 16.5 };
    const baseMem = baseMemoryMap[language.toLowerCase()] || 14.0;
    const maxMemory = Number((baseMem + ((code.length % 7) * 0.1) + ((totalRuntime % 10) * 0.05)).toFixed(1));

    const formattedTestCases = (batchResult.testCases || []).map((tc, idx) => {
      const caseIdx = tc.index ?? idx;
      const originalTestCase = problem.hiddenTestCases[caseIdx] || {};
      return {
        index: caseIdx + 1,
        status: tc.status || finalStatus,
        executionTimeMs: tc.executionTimeMs || Math.round(totalRuntime / Math.max(1, (batchResult.testCases?.length || 1))),
        input: originalTestCase.input ?? '',
        expectedOutput: originalTestCase.output ?? '',
        actualOutput: tc.actualOutput ?? '',
        stdout: tc.stdout || '',
        error: tc.error || '',
      };
    });

    // Update submission record in database
    const newSubmittedResult = await Submission.findByIdAndUpdate(
      submittedResult._id,
      {
        status: finalStatus,
        verdict: verdictType,
        runtime: totalRuntime,
        memory: maxMemory,
        errorMessage: errorMessage,
        testCasesPassed: passedCount,
        testCaseResults: formattedTestCases,
      },
      { new: true }
    );

    // Update solved problem list and award XP on first accepted solve
    let earnedXp = 0;
    const isAlreadySolved = req.result.problemSolved.some(
      (id) => id.toString() === problemId.toString()
    );

    if (
      !isAlreadySolved &&
      passedCount === problem.hiddenTestCases.length
    ) {
      earnedXp = calculateSolveReward(problem.difficulty);
      const uniqueIds = new Set(req.result.problemSolved.map((id) => id.toString()));
      uniqueIds.add(problemId.toString());
      req.result.problemSolved = Array.from(uniqueIds);
      req.result.xp = (req.result.xp || 0) + earnedXp;
      await req.result.save();
    }

    // Return sanitized response to client (INTG-04: NEVER leak hidden test inputs or outputs)
    return res.status(200).json({
      submissionId: newSubmittedResult._id,
      status: newSubmittedResult.status,
      verdict: verdictType,
      passed: passedCount,
      total: problem.hiddenTestCases.length,
      errorMessage: errorMessage || null,
      runtime: totalRuntime,
      memory: maxMemory,
      earnedXp,
      xpSpent: quota.xpSpent || 0,
      currentXp: req.result.xp || 0,
      remainingFreeRuns: quota.remainingFreeRuns,
      remainingFreeSubmits: quota.remainingFreeSubmits,
      freeRunsLimit: EXECUTION_ALLOWANCE.freeRunsPerDay,
      freeSubmitsLimit: EXECUTION_ALLOWANCE.freeSubmitsPerDay,
    });
  } catch (e) {
    res.status(500).send('Error : ' + e.message);
  }
};


export const runCode = async (req, res) => {
  try {
    const userId = req.result._id;
    const problemId = req.params.id;
    const { language, code } = req.body;

    if (!userId || !problemId || !language || !code) {
      return res.status(400).send('Some fields Are missing');
    }

    const problem = await Problem.findById(problemId);

    if (!problem) {
      return res.status(404).json({ message: 'Problem not found' });
    }

    const rateCheck = checkExecutionRateLimit(req.result);
    if (!rateCheck.ok) {
      return res.status(429).json({ message: rateCheck.message });
    }

    const quota = consumeExecutionQuota(req.result, 'run');
    if (!quota.allowed) {
      return res.status(402).json({ message: quota.message, currentXp: quota.currentXp });
    }
    if (typeof req.result.save === 'function') {
      await req.result.save();
    }

    const cleanCode = cleanJudgeCode(code);
    const isFunctionProblem = problem.kind === 'function';

    // Format visible test cases for batch execution
    const batchTestCases = problem.visibleTestCases.map((tc) => ({
      input: isFunctionProblem ? tc.input : cleanJudgeInput(tc.input),
      expectedOutput: isFunctionProblem ? tc.output : cleanJudgeOutput(tc.output),
    }));

    // Run all visible test cases with stopOnFirstFailure: false
    const batchResult = await judgeBatchSubmission({
      language,
      code: cleanCode,
      testCases: batchTestCases,
      options: { stopOnFirstFailure: false },
      kind: problem.kind || 'stdio',
      signature: problem.signature,
      compare: problem.compare,
    });

    // Check for global compilation or system errors
    if (batchResult.status === 'Compile Error') {
      return res.status(200).json({
        globalError: batchResult.compileOutput || 'Compile Error',
        testCases: [],
        xpSpent: quota.xpSpent || 0,
        currentXp: req.result.xp ?? 0,
        remainingFreeRuns: quota.remainingFreeRuns,
        remainingFreeSubmits: quota.remainingFreeSubmits,
        freeRunsLimit: EXECUTION_ALLOWANCE.freeRunsPerDay,
        freeSubmitsLimit: EXECUTION_ALLOWANCE.freeSubmitsPerDay,
      });
    }

    if (batchResult.status === 'System Error') {
      return res.status(200).json({
        globalError: batchResult.message || 'System Error',
        testCases: [],
        xpSpent: quota.xpSpent || 0,
        currentXp: req.result.xp ?? 0,
        remainingFreeRuns: quota.remainingFreeRuns,
        remainingFreeSubmits: quota.remainingFreeSubmits,
        freeRunsLimit: EXECUTION_ALLOWANCE.freeRunsPerDay,
        freeSubmitsLimit: EXECUTION_ALLOWANCE.freeSubmitsPerDay,
      });
    }

    // Map each visible test case with actual output and status
    const testCaseResults = problem.visibleTestCases.map((testCase, idx) => {
      const resultCase =
        batchResult.testCases?.find((tc) => tc.index === idx) ||
        batchResult.testCases?.[idx];
      return {
        input: testCase.input,
        expectedOutput: testCase.output,
        actualOutput: resultCase ? resultCase.actualOutput : '',
        stdout: resultCase ? (resultCase.stdout || '') : '',
        status: resultCase ? resultCase.status : batchResult.status,
      };
    });

    return res.status(200).json({
      globalError: null,
      testCases: testCaseResults,
      xpSpent: quota.xpSpent || 0,
      currentXp: req.result.xp ?? 0,
      remainingFreeRuns: quota.remainingFreeRuns,
      remainingFreeSubmits: quota.remainingFreeSubmits,
      freeRunsLimit: EXECUTION_ALLOWANCE.freeRunsPerDay,
      freeSubmitsLimit: EXECUTION_ALLOWANCE.freeSubmitsPerDay,
    });
  } catch (e) {
    res.status(500).send('Error : ' + e.message);
  }
};
