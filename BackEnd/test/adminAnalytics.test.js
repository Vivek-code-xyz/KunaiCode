import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { User } from '../src/models/user.js';
import { Problem } from '../src/models/problem.js';
import { Submission } from '../src/models/submission.js';
import { Tag } from '../src/models/tag.js';
import { getAdminAnalytics } from '../src/Controllers/adminAnalyticsController.js';

describe('Admin Analytics Engine (BackEnd)', () => {
  let origUserCount = User.countDocuments;
  let origUserFind = User.find;
  let origProblemCount = Problem.countDocuments;
  let origProblemFind = Problem.find;
  let origProblemAggregate = Problem.aggregate;
  let origSubmissionCount = Submission.countDocuments;
  let origSubmissionFind = Submission.find;
  let origSubmissionAggregate = Submission.aggregate;
  let origTagCount = Tag.countDocuments;

  after(() => {
    User.countDocuments = origUserCount;
    User.find = origUserFind;
    Problem.countDocuments = origProblemCount;
    Problem.find = origProblemFind;
    Problem.aggregate = origProblemAggregate;
    Submission.countDocuments = origSubmissionCount;
    Submission.find = origSubmissionFind;
    Submission.aggregate = origSubmissionAggregate;
    Tag.countDocuments = origTagCount;
  });

  function createMockRes() {
    return {
      statusCode: null,
      data: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.data = payload;
        return this;
      },
    };
  }

  it('getAdminAnalytics rejects non-admin users with 403', async () => {
    const req = {
      result: { _id: 'user-2', role: 'user' },
    };
    const res = createMockRes();

    await getAdminAnalytics(req, res);

    assert.equal(res.statusCode, 403);
    assert.ok(res.data.error.includes('Admin access required'));
  });

  it('getAdminAnalytics returns comprehensive platform analytics for admin', async () => {
    User.countDocuments = async (filter) => {
      if (filter?.isVerified) return 80;
      if (filter?.role === 'admin') return 3;
      if (filter?.createdAt) return 25;
      return 100;
    };

    Problem.countDocuments = async (filter) => {
      if (filter?.difficulty === 'easy') return 15;
      if (filter?.difficulty === 'medium') return 20;
      if (filter?.difficulty === 'hard') return 5;
      return 40;
    };

    Tag.countDocuments = async () => 19;

    Submission.countDocuments = async (filter) => {
      if (filter?.status === 'accepted') return 300;
      return 500;
    };

    Problem.aggregate = async () => [
      { _id: 'array', count: 18 },
      { _id: 'dp', count: 10 },
    ];

    Submission.aggregate = async () => [
      { _id: 'Accepted', count: 300 },
      { _id: 'Wrong Answer', count: 150 },
    ];

    const mockQuery = {
      sort() {
        return this;
      },
      limit() {
        return this;
      },
      populate() {
        return this;
      },
      select: async () => [],
    };

    Submission.find = () => mockQuery;
    Problem.find = () => mockQuery;
    User.find = () => mockQuery;

    const req = {
      result: { _id: 'admin-1', role: 'admin' },
    };
    const res = createMockRes();

    await getAdminAnalytics(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.data.users.total, 100);
    assert.equal(res.data.users.verified, 80);
    assert.equal(res.data.users.verifiedPercentage, 80);
    assert.equal(res.data.problems.total, 40);
    assert.equal(res.data.problems.difficulty.easy, 15);
    assert.equal(res.data.problems.difficulty.medium, 20);
    assert.equal(res.data.submissions.total, 500);
    assert.equal(res.data.submissions.accepted, 300);
    assert.equal(res.data.submissions.acceptanceRate, 60);
    assert.ok(res.data.judge);
    assert.ok(Array.isArray(res.data.recentActivity.submissions));
  });
});
