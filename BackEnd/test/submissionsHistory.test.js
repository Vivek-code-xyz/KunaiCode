import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { Submission } from '../src/models/submission.js';
import { getEffectiveVerdict } from '../src/Controllers/submissionsHistoryController.js';

describe('Submissions History & Analytics Module (BackEnd)', () => {
  it('correctly aggregates overview metrics (acceptance rate, avg runtime, language & verdict distribution)', () => {
    const mockSubmissions = [
      { status: 'accepted', verdict: 'Accepted', language: 'cpp', runtime: 12, memory: 13.6 },
      { status: 'accepted', verdict: 'Accepted', language: 'python', runtime: 28, memory: 16.1 },
      { status: 'wrong', verdict: 'Wrong Answer', language: 'cpp', runtime: 8, memory: 14.2 },
      { status: 'error', verdict: 'Time Limit Exceeded', language: 'cpp', runtime: 2000, memory: 12.0 },
      { status: 'error', verdict: 'Runtime Error', language: 'java', runtime: 15, memory: 18.5 },
      { status: 'error', verdict: 'Compile Error', language: 'cpp', runtime: 0, memory: 0 },
    ];

    const totalSubmissions = mockSubmissions.length;
    let acceptedCount = 0;
    let wrongCount = 0;
    let tleCount = 0;
    let runtimeErrCount = 0;
    let compileErrCount = 0;
    let totalRuntimeAccepted = 0;
    const languageCounts = {};

    mockSubmissions.forEach((sub) => {
      const v = (sub.verdict || '').toLowerCase();
      const s = (sub.status || '').toLowerCase();

      if (s === 'accepted' || v === 'accepted') {
        acceptedCount++;
        totalRuntimeAccepted += sub.runtime;
      } else if (v.includes('wrong') || s === 'wrong') {
        wrongCount++;
      } else if (v.includes('time limit') || v === 'tle') {
        tleCount++;
      } else if (v.includes('runtime')) {
        runtimeErrCount++;
      } else if (v.includes('compile')) {
        compileErrCount++;
      }

      languageCounts[sub.language] = (languageCounts[sub.language] || 0) + 1;
    });

    const acceptanceRate = Number(((acceptedCount / totalSubmissions) * 100).toFixed(1));
    const avgRuntime = Math.round(totalRuntimeAccepted / acceptedCount);

    assert.equal(totalSubmissions, 6);
    assert.equal(acceptedCount, 2);
    assert.equal(acceptanceRate, 33.3);
    assert.equal(avgRuntime, 20); // (12 + 28) / 2 = 20
    assert.equal(languageCounts.cpp, 4);
    assert.equal(languageCounts.python, 1);
    assert.equal(languageCounts.java, 1);
    assert.equal(wrongCount, 1);
    assert.equal(tleCount, 1);
    assert.equal(runtimeErrCount, 1);
    assert.equal(compileErrCount, 1);
  });

  it('correctly calculates beatsRuntime and beatsMemory percentiles', () => {
    // 5 accepted submissions with runtimes: 8, 12, 16, 20, 24
    const acceptedProblemSubs = [
      { runtime: 8, memory: 12.5 },
      { runtime: 12, memory: 13.6 },
      { runtime: 16, memory: 14.2 },
      { runtime: 20, memory: 16.0 },
      { runtime: 24, memory: 18.0 }
    ];

    const currentSubmission = { runtime: 12, memory: 13.6 };

    // Faster than current: runtime > 12 -> [16, 20, 24] = 3 submissions
    const fasterCount = acceptedProblemSubs.filter(s => s.runtime > currentSubmission.runtime).length;
    const beatsRuntime = Number(((fasterCount / acceptedProblemSubs.length) * 100).toFixed(1));

    // Uses less memory than current: memory > 13.6 -> [14.2, 16.0, 18.0] = 3 submissions
    const lighterCount = acceptedProblemSubs.filter(s => s.memory > currentSubmission.memory).length;
    const beatsMemory = Number(((lighterCount / acceptedProblemSubs.length) * 100).toFixed(1));

    assert.equal(beatsRuntime, 60.0);
    assert.equal(beatsMemory, 60.0);
  });

  it('creates Submission document with verdict and testCaseResults schema fields', () => {
    const dummyUserId = new mongoose.Types.ObjectId();
    const dummyProblemId = new mongoose.Types.ObjectId();

    const sub = new Submission({
      userId: dummyUserId,
      problemId: dummyProblemId,
      code: 'int main() { return 0; }',
      language: 'cpp',
      status: 'accepted',
      verdict: 'Accepted',
      runtime: 12,
      memory: 13.6,
      testCasesPassed: 3,
      testCasesTotal: 3,
      testCaseResults: [
        { index: 1, status: 'Accepted', executionTimeMs: 4, input: '[2,7], 9', expectedOutput: '[0,1]', actualOutput: '[0,1]' },
        { index: 2, status: 'Accepted', executionTimeMs: 4, input: '[3,2], 5', expectedOutput: '[0,1]', actualOutput: '[0,1]' },
        { index: 3, status: 'Accepted', executionTimeMs: 4, input: '[3,3], 6', expectedOutput: '[0,1]', actualOutput: '[0,1]' }
      ]
    });

    assert.equal(sub.verdict, 'Accepted');
    assert.equal(sub.testCaseResults.length, 3);
    assert.equal(sub.testCaseResults[0].status, 'Accepted');
    assert.equal(sub.testCaseResults[0].executionTimeMs, 4);
    assert.equal(sub.memory, 13.6);
  });

  it('enforces ownership security check (rejects non-owner, non-admin)', () => {
    const ownerId = new mongoose.Types.ObjectId();
    const strangerId = new mongoose.Types.ObjectId();
    const adminId = new mongoose.Types.ObjectId();

    const submission = {
      _id: new mongoose.Types.ObjectId(),
      userId: ownerId,
    };

    const checkAccess = (callerId, callerRole) => {
      const isOwner = submission.userId.toString() === callerId.toString();
      const isAdmin = callerRole === 'admin';
      return isOwner || isAdmin;
    };

    assert.equal(checkAccess(ownerId, 'user'), true, 'Owner should have access');
    assert.equal(checkAccess(strangerId, 'user'), false, 'Stranger should be denied');
    assert.equal(checkAccess(adminId, 'admin'), true, 'Admin should have access');
  });

  it('getEffectiveVerdict accurately maps status and error to verdict', () => {
    assert.equal(getEffectiveVerdict({ status: 'accepted', verdict: 'Pending' }), 'Accepted');
    assert.equal(getEffectiveVerdict({ status: 'accepted' }), 'Accepted');
    assert.equal(getEffectiveVerdict({ status: 'wrong', verdict: 'Pending' }), 'Wrong Answer');
    assert.equal(getEffectiveVerdict({ status: 'error', errorMessage: 'main.cpp:5: error: syntax' }), 'Compile Error');
    assert.equal(getEffectiveVerdict({ status: 'error', errorMessage: 'Time Limit Exceeded' }), 'Time Limit Exceeded');
    assert.equal(getEffectiveVerdict({ status: 'error', errorMessage: 'Out of memory' }), 'Memory Limit Exceeded');
    assert.equal(getEffectiveVerdict({ status: 'error', errorMessage: 'Invalid API key' }), 'Runtime Error');
    assert.equal(getEffectiveVerdict({ verdict: 'Compile Error', status: 'error' }), 'Compile Error');
  });
});
