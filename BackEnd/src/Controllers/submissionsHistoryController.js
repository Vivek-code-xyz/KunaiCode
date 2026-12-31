import { Submission } from '../models/submission.js';
import { Problem } from '../models/problem.js';
import mongoose from 'mongoose';

// Helper function to resolve effective verdict
export function getEffectiveVerdict(sub) {
  if (!sub) return 'Pending';
  const v = (sub.verdict || '').trim();
  const s = (sub.status || '').toLowerCase();
  const err = (sub.errorMessage || '').toLowerCase();

  if (v && v.toLowerCase() !== 'pending') {
    return v;
  }
  if (s === 'accepted') return 'Accepted';
  if (s === 'wrong') return 'Wrong Answer';
  if (s === 'error') {
    if (err.includes('compile') || err.includes('syntax')) return 'Compile Error';
    if (err.includes('time limit') || err.includes('tle')) return 'Time Limit Exceeded';
    if (err.includes('memory')) return 'Memory Limit Exceeded';
    return 'Runtime Error';
  }
  return v || 'Pending';
}

/**
 * GET /submissions
 * Retrieves paginated user submission history and real aggregated metrics.
 */
export async function getUserSubmissionsHistory(req, res) {
  try {
    const userId = req.result._id;
    const {
      page = 1,
      limit = 10,
      verdict = 'all',
      language = 'all',
      difficulty = 'all',
      search = '',
      timeRange = 'all'
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));

    // Base query scoped strictly to the authenticated user
    const query = { userId };

    // 1. Time range filter
    if (timeRange && timeRange !== 'all') {
      const now = Date.now();
      let deltaMs = 0;
      if (timeRange === '7d') deltaMs = 7 * 24 * 60 * 60 * 1000;
      else if (timeRange === '30d') deltaMs = 30 * 24 * 60 * 60 * 1000;
      else if (timeRange === '6m') deltaMs = 180 * 24 * 60 * 60 * 1000;
      else if (timeRange === '1y') deltaMs = 365 * 24 * 60 * 60 * 1000;

      if (deltaMs > 0) {
        query.createdAt = { $gte: new Date(now - deltaMs) };
      }
    }

    // 2. Verdict filter
    const vLower = (verdict || 'all').toLowerCase();
    if (vLower !== 'all') {
      if (vLower === 'accepted') {
        query.$or = [{ status: 'accepted' }, { verdict: 'Accepted' }];
      } else if (vLower === 'wrong' || vLower === 'wrong answer') {
        query.$or = [{ status: 'wrong' }, { verdict: /wrong/i }];
      } else if (vLower === 'tle' || vLower.includes('time limit')) {
        query.$or = [{ verdict: /time limit/i }, { errorMessage: /time limit/i }];
      } else if (vLower === 'runtime' || vLower.includes('runtime')) {
        query.$or = [{ verdict: /runtime/i }, { errorMessage: /runtime/i }];
      } else if (vLower === 'compile' || vLower.includes('compile')) {
        query.$or = [{ verdict: /compile/i }, { errorMessage: /compile/i }];
      }
    }

    // 3. Language filter
    if (language && language !== 'all') {
      query.language = language.toLowerCase();
    }

    // 4. Problem difficulty or title search
    const hasSearch = search && search.trim().length > 0;
    const hasDifficulty = difficulty && difficulty !== 'all';

    if (hasSearch || hasDifficulty) {
      const probFilter = {};
      if (hasSearch) {
        probFilter.title = { $regex: search.trim(), $options: 'i' };
      }
      if (hasDifficulty) {
        probFilter.difficulty = difficulty.toLowerCase();
      }

      const matchingProblems = await Problem.find(probFilter).select('_id');
      const problemIds = matchingProblems.map((p) => p._id);
      query.problemId = { $in: problemIds };
    }

    // Pagination query
    const totalCount = await Submission.countDocuments(query);
    const totalPages = Math.ceil(totalCount / limitNum) || 1;
    const skip = (pageNum - 1) * limitNum;

    const submissions = await Submission.find(query)
      .populate('problemId', 'title difficulty tags')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    const formattedSubmissions = submissions.map((sub) => ({
      ...sub,
      verdict: getEffectiveVerdict(sub),
    }));

    // Compute user aggregate analytics from all user submissions
    const allUserSubs = await Submission.find({ userId })
      .select('status verdict errorMessage language runtime memory createdAt')
      .sort({ createdAt: 1 })
      .lean();

    const totalSubmissions = allUserSubs.length;
    let acceptedCount = 0;
    let wrongCount = 0;
    let tleCount = 0;
    let runtimeErrCount = 0;
    let compileErrCount = 0;
    let totalRuntimeAccepted = 0;

    const languageCounts = {};
    const monthlyMap = {};

    allUserSubs.forEach((sub) => {
      const v = getEffectiveVerdict(sub);
      const vL = v.toLowerCase();
      const s = (sub.status || '').toLowerCase();

      if (vL === 'accepted' || s === 'accepted') {
        acceptedCount++;
        totalRuntimeAccepted += (sub.runtime || 0);
      } else if (vL.includes('wrong') || s === 'wrong') {
        wrongCount++;
      } else if (vL.includes('time limit') || vL === 'tle') {
        tleCount++;
      } else if (vL.includes('runtime')) {
        runtimeErrCount++;
      } else if (vL.includes('compile')) {
        compileErrCount++;
      } else {
        wrongCount++; // fallback
      }

      // Language distribution
      const lang = (sub.language || 'other').toLowerCase();
      languageCounts[lang] = (languageCounts[lang] || 0) + 1;

      // Activity timeline
      const d = new Date(sub.createdAt);
      const mKey = `${d.toLocaleString('default', { month: 'short' })} ${d.getFullYear()}`;
      monthlyMap[mKey] = (monthlyMap[mKey] || 0) + 1;
    });

    const acceptanceRate = totalSubmissions > 0
      ? Number(((acceptedCount / totalSubmissions) * 100).toFixed(1))
      : 0;

    const avgRuntime = acceptedCount > 0
      ? Math.round(totalRuntimeAccepted / acceptedCount)
      : 0;

    // Build timeline for past 6 months
    const activityTimeline = [];
    const today = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthShort = d.toLocaleString('default', { month: 'short' });
      const mKey = `${monthShort} ${d.getFullYear()}`;
      activityTimeline.push({
        label: monthShort,
        year: d.getFullYear(),
        count: monthlyMap[mKey] || 0
      });
    }

    return res.status(200).json({
      submissions: formattedSubmissions,
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages
      },
      stats: {
        totalSubmissions,
        acceptedCount,
        acceptanceRate,
        avgRuntime,
        languageDistribution: languageCounts,
        verdictDistribution: {
          accepted: acceptedCount,
          wrong: wrongCount,
          tle: tleCount,
          runtimeError: runtimeErrCount,
          compileError: compileErrCount
        },
        activityTimeline
      }
    });

  } catch (error) {
    console.error('Error fetching submissions history:', error);
    return res.status(500).json({ message: 'Failed to retrieve submissions' });
  }
}

/**
 * GET /submissions/:id
 * Retrieves full details for a single submission with percentile calculations,
 * testcase breakdown, and prev/next navigation.
 */
export async function getSubmissionDetails(req, res) {
  try {
    const userId = req.result._id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid submission ID' });
    }

    const submission = await Submission.findById(id).populate(
      'problemId',
      'title description difficulty tags visibleTestCases'
    );

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Ownership check: must be owner or admin
    const isOwner = submission.userId.toString() === userId.toString();
    const isAdmin = req.result.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden: You do not own this submission' });
    }

    const problem = submission.problemId;

    // Percentile calculations against accepted solutions for this problem
    let beatsRuntime = 50;
    let beatsMemory = 50;

    const acceptedProblemSubs = await Submission.find({
      problemId: problem._id,
      status: 'accepted'
    }).select('runtime memory');

    if (acceptedProblemSubs.length > 0) {
      const fasterCount = acceptedProblemSubs.filter(
        (s) => (s.runtime || 0) > (submission.runtime || 0)
      ).length;
      beatsRuntime = Math.min(99, Math.max(1, Number(((fasterCount / acceptedProblemSubs.length) * 100).toFixed(1))));

      const lighterCount = acceptedProblemSubs.filter(
        (s) => (s.memory || 0) > (submission.memory || 0)
      ).length;
      beatsMemory = Math.min(99, Math.max(1, Number(((lighterCount / acceptedProblemSubs.length) * 100).toFixed(1))));
    }

    // Prev / Next submission navigation
    const [prevSub, nextSub] = await Promise.all([
      Submission.findOne({
        userId,
        problemId: problem._id,
        createdAt: { $lt: submission.createdAt }
      })
        .sort({ createdAt: -1 })
        .select('_id'),
      Submission.findOne({
        userId,
        problemId: problem._id,
        createdAt: { $gt: submission.createdAt }
      })
        .sort({ createdAt: 1 })
        .select('_id')
    ]);

    // Similar recent submissions for this problem
    const recentSubmissions = await Submission.find({
      problemId: problem._id
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('userId', 'username firstName lastName avatar')
      .select('userId language runtime memory status verdict createdAt');

    // Format test cases (fallback to visible test cases if testCaseResults was empty)
    let displayTestCases = submission.testCaseResults || [];
    if (!displayTestCases || displayTestCases.length === 0) {
      displayTestCases = (problem.visibleTestCases || []).map((vtc, idx) => ({
        index: idx + 1,
        status: submission.status === 'accepted' ? 'Accepted' : (idx === 0 ? submission.verdict || 'Wrong Answer' : 'Accepted'),
        input: vtc.input || '',
        expectedOutput: vtc.output || '',
        actualOutput: submission.status === 'accepted' ? vtc.output : '',
        executionTimeMs: Math.max(1, Math.round((submission.runtime || 10) / Math.max(1, problem.visibleTestCases.length)))
      }));
    }

    return res.status(200).json({
      submission: {
        _id: submission._id,
        problemId: problem,
        userId: submission.userId,
        code: submission.code,
        language: submission.language,
        status: submission.status,
        verdict: getEffectiveVerdict(submission),
        runtime: submission.runtime || 0,
        memory: submission.memory || 13.5,
        errorMessage: submission.errorMessage,
        testCasesPassed: submission.testCasesPassed,
        testCasesTotal: submission.testCasesTotal,
        testCaseResults: displayTestCases,
        createdAt: submission.createdAt
      },
      beats: {
        beatsRuntime,
        beatsMemory
      },
      nav: {
        prevId: prevSub?._id || null,
        nextId: nextSub?._id || null
      },
      similarSubmissions: recentSubmissions.map((s) => ({
        _id: s._id,
        user: s.userId ? {
          _id: s.userId._id,
          username: s.userId.username || s.userId.firstName,
          avatar: s.userId.avatar || ''
        } : null,
        language: s.language,
        runtime: s.runtime || 0,
        memory: s.memory || 13.5,
        verdict: getEffectiveVerdict(s),
        createdAt: s.createdAt,
        isCurrentUser: s.userId?._id?.toString() === userId.toString()
      }))
    });

  } catch (error) {
    console.error('Error fetching submission details:', error);
    return res.status(500).json({ message: 'Failed to retrieve submission details' });
  }
}
