import { Problem } from '../models/problem.js';
import { User } from '../models/user.js';
import { calculateUnlockCosts, getExecutionQuota } from '../utils/xpCosts.js';

export const getUnlockStatus = async (req, res) => {
  try {
    const userId = req.result._id;
    const problemId = req.params.id;

    if (!problemId) {
      return res.status(400).json({ message: 'Problem ID is required' });
    }

    const problem = await Problem.findById(problemId);
    if (!problem) {
      return res.status(404).json({ message: 'Problem not found' });
    }

    const costs = calculateUnlockCosts(problem.difficulty);

    // Refresh user from DB to get the latest XP and unlocked state
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(200).json({
        unlockedAI: true,
        unlockedSolution: true,
        unlockedEditorial: true,
        costs,
        currentXp: user.xp || 0,
        dailyQuota: getExecutionQuota(user),
        isAdmin: true,
      });
    }

    const record = user.unlockedProblems?.find(
      (p) => p.problemId?.toString() === problemId.toString()
    );

    return res.status(200).json({
      unlockedAI: Boolean(record?.unlockedAI),
      unlockedSolution: Boolean(record?.unlockedSolution),
      unlockedEditorial: Boolean(record?.unlockedEditorial),
      costs,
      currentXp: user.xp || 0,
      dailyQuota: getExecutionQuota(user),
      isAdmin: false,
    });
  } catch (err) {
    console.error('getUnlockStatus error:', err);
    return res.status(500).json({ message: 'Server error: ' + err.message });
  }
};

export const unlockProblemFeature = async (req, res) => {
  try {
    const userId = req.result._id;
    const problemId = req.params.id;
    const { feature } = req.body;

    const allowedFeatures = ['ai', 'solution', 'editorial'];
    if (!feature || !allowedFeatures.includes(feature)) {
      return res.status(400).json({
        message: 'Invalid feature. Must be one of: ai, solution, editorial',
      });
    }

    const problem = await Problem.findById(problemId);
    if (!problem) {
      return res.status(404).json({ message: 'Problem not found' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const costs = calculateUnlockCosts(problem.difficulty);
    const requiredXp = costs[feature];

    if (user.role === 'admin') {
      return res.status(200).json({
        message: 'Admin has unlimited access to all features',
        feature,
        remainingXp: user.xp || 0,
        unlockedAI: true,
        unlockedSolution: true,
        unlockedEditorial: true,
      });
    }

    let record = user.unlockedProblems.find(
      (p) => p.problemId?.toString() === problemId.toString()
    );

    if (!record) {
      user.unlockedProblems.push({
        problemId,
        unlockedAI: false,
        unlockedSolution: false,
        unlockedEditorial: false,
      });
      record = user.unlockedProblems[user.unlockedProblems.length - 1];
    }

    const isAlreadyUnlocked =
      (feature === 'ai' && record.unlockedAI) ||
      (feature === 'solution' && record.unlockedSolution) ||
      (feature === 'editorial' && record.unlockedEditorial);

    if (isAlreadyUnlocked) {
      return res.status(200).json({
        message: `Feature '${feature}' is already unlocked`,
        feature,
        remainingXp: user.xp || 0,
        unlockedAI: record.unlockedAI,
        unlockedSolution: record.unlockedSolution,
        unlockedEditorial: record.unlockedEditorial,
      });
    }

    const currentXp = user.xp || 0;
    if (currentXp < requiredXp) {
      return res.status(400).json({
        message: `Insufficient XP. You need ${requiredXp} XP to unlock this feature, but only have ${currentXp} XP.`,
        requiredXp,
        currentXp,
        shortfall: requiredXp - currentXp,
      });
    }

    // Deduct XP and unlock feature
    user.xp = currentXp - requiredXp;
    if (feature === 'ai') record.unlockedAI = true;
    if (feature === 'solution') record.unlockedSolution = true;
    if (feature === 'editorial') record.unlockedEditorial = true;

    await user.save();

    return res.status(200).json({
      message: `Successfully unlocked ${feature} feature!`,
      feature,
      cost: requiredXp,
      remainingXp: user.xp,
      unlockedAI: record.unlockedAI,
      unlockedSolution: record.unlockedSolution,
      unlockedEditorial: record.unlockedEditorial,
    });
  } catch (err) {
    console.error('unlockProblemFeature error:', err);
    return res.status(500).json({ message: 'Server error: ' + err.message });
  }
};
