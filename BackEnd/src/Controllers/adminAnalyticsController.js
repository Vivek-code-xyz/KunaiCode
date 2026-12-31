import { User } from '../models/user.js';
import { Problem } from '../models/problem.js';
import { Submission } from '../models/submission.js';
import { Tag } from '../models/tag.js';
import { getJudgeUsage } from '../utils/judgeClient.js';

async function checkJudgeHealth() {
  return getJudgeUsage();
}

export const getAdminAnalytics = async (req, res) => {
  try {
    if (req.result?.role !== 'admin') {
      return res.status(403).json({ error: 'Permission denied: Admin access required' });
    }

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // Parallel metric queries
    const [
      totalUsers,
      verifiedUsers,
      adminUsers,
      recentUsersCount,
      totalProblems,
      easyProblems,
      mediumProblems,
      hardProblems,
      totalTags,
      totalSubmissions,
      acceptedSubmissions,
      tagAggregation,
      verdictAggregation,
      languageAggregation,
      activityTimeline,
      judgeHealth,
      recentSubmissions,
      recentProblems,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isVerified: true }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),

      Problem.countDocuments(),
      Problem.countDocuments({ difficulty: 'easy' }),
      Problem.countDocuments({ difficulty: 'medium' }),
      Problem.countDocuments({ difficulty: 'hard' }),
      Tag.countDocuments(),

      Submission.countDocuments(),
      Submission.countDocuments({ status: 'accepted' }),

      // Tags breakdown
      Problem.aggregate([
        { $unwind: '$tags' },
        { $group: { _id: { $toLower: '$tags' }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 15 },
      ]),

      // Verdict breakdown
      Submission.aggregate([
        { $group: { _id: '$verdict', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Language breakdown
      Submission.aggregate([
        { $group: { _id: '$language', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // 30-day activity timeline
      Submission.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
            accepted: {
              $sum: { $cond: [{ $eq: ['$status', 'accepted'] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Judge status
      checkJudgeHealth(),

      // Recent items
      Submission.find({})
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('userId', 'name email username avatar')
        .populate('problemId', 'title difficulty tags')
        .select('_id userId problemId language status verdict runtime memory createdAt'),

      Problem.find({})
        .sort({ createdAt: -1 })
        .limit(5)
        .select('_id title difficulty tags createdAt'),

      User.find({})
        .sort({ createdAt: -1 })
        .limit(5)
        .select('_id name email username role isVerified xp createdAt'),
    ]);

    const acceptanceRate = totalSubmissions > 0
      ? Number(((acceptedSubmissions / totalSubmissions) * 100).toFixed(1))
      : 0;

    const formattedVerdicts = verdictAggregation.reduce((acc, curr) => {
      const key = curr._id || 'Unknown';
      acc[key] = curr.count;
      return acc;
    }, {});

    const formattedLanguages = languageAggregation.reduce((acc, curr) => {
      const key = curr._id || 'other';
      acc[key] = curr.count;
      return acc;
    }, {});

    const formattedTags = tagAggregation.map((t) => ({
      name: t._id,
      count: t.count,
    }));

    res.status(200).json({
      users: {
        total: totalUsers,
        verified: verifiedUsers,
        admins: adminUsers,
        recentSignups: recentUsersCount,
        verifiedPercentage: totalUsers > 0 ? Number(((verifiedUsers / totalUsers) * 100).toFixed(1)) : 0,
      },
      problems: {
        total: totalProblems,
        difficulty: {
          easy: easyProblems,
          medium: mediumProblems,
          hard: hardProblems,
        },
        tagsCount: totalTags,
        topTags: formattedTags,
      },
      submissions: {
        total: totalSubmissions,
        accepted: acceptedSubmissions,
        acceptanceRate,
        verdicts: formattedVerdicts,
        languages: formattedLanguages,
        activityTimeline,
      },
      judge: judgeHealth,
      recentActivity: {
        submissions: recentSubmissions,
        problems: recentProblems,
        users: recentUsers,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve admin analytics: ' + err.message });
  }
};
