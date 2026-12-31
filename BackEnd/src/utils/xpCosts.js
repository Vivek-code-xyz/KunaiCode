/**
 * XP Economy cost calculators for problem feature unlocks and submission rewards.
 */

export const AI_PROMPT_XP_COST = 5;

export const UNLOCK_COSTS_BY_DIFFICULTY = {
  easy: {
    ai: 5,
    solution: 25,
    editorial: 10,
  },
  medium: {
    ai: 5,
    solution: 50,
    editorial: 10,
  },
  hard: {
    ai: 5,
    solution: 75,
    editorial: 10,
  },
};

export const SOLVE_REWARDS_BY_DIFFICULTY = {
  easy: 25,
  medium: 50,
  hard: 75,
};

export const calculateUnlockCosts = (difficulty) => {
  const diff = (difficulty || 'easy').toLowerCase();
  return (
    UNLOCK_COSTS_BY_DIFFICULTY[diff] || UNLOCK_COSTS_BY_DIFFICULTY.easy
  );
};

export const calculateSolveReward = (difficulty) => {
  const diff = (difficulty || 'easy').toLowerCase();
  return (
    SOLVE_REWARDS_BY_DIFFICULTY[diff] || SOLVE_REWARDS_BY_DIFFICULTY.easy
  );
};

export const EXECUTION_ALLOWANCE = {
  freeRunsPerDay: 5,
  freeSubmitsPerDay: 5,
  runXpCost: 2,
  submitXpCost: 5,
};

const todayDateKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const getExecutionQuota = (user) => {
  if (!user || user.role === 'admin') {
    return {
      remainingFreeRuns: EXECUTION_ALLOWANCE.freeRunsPerDay,
      remainingFreeSubmits: EXECUTION_ALLOWANCE.freeSubmitsPerDay,
      freeRunsLimit: EXECUTION_ALLOWANCE.freeRunsPerDay,
      freeSubmitsLimit: EXECUTION_ALLOWANCE.freeSubmitsPerDay,
      runXpCost: 0,
      submitXpCost: 0,
      aiPromptCost: 0,
    };
  }
  const today = todayDateKey();
  const usage = user.dailyUsage?.date === today ? user.dailyUsage : { runs: 0, submits: 0 };
  return {
    remainingFreeRuns: Math.max(0, EXECUTION_ALLOWANCE.freeRunsPerDay - (usage.runs || 0)),
    remainingFreeSubmits: Math.max(0, EXECUTION_ALLOWANCE.freeSubmitsPerDay - (usage.submits || 0)),
    freeRunsLimit: EXECUTION_ALLOWANCE.freeRunsPerDay,
    freeSubmitsLimit: EXECUTION_ALLOWANCE.freeSubmitsPerDay,
    runXpCost: EXECUTION_ALLOWANCE.runXpCost,
    submitXpCost: EXECUTION_ALLOWANCE.submitXpCost,
    aiPromptCost: AI_PROMPT_XP_COST,
  };
};

/**
 * Enforces Option A: 5 free runs/day + 3 free submits/day, then deducts XP
 * from the single unified user.xp balance. Admins bypass limits and costs.
 */
export const consumeExecutionQuota = (user, kind = 'run') => {
  if (!user || user.role === 'admin') {
    return { allowed: true, xpSpent: 0, remainingFreeRuns: Infinity, remainingFreeSubmits: Infinity };
  }

  const today = todayDateKey();
  if (!user.dailyUsage || user.dailyUsage.date !== today) {
    user.dailyUsage = { date: today, runs: 0, submits: 0 };
  }

  const isSubmit = kind === 'submit';
  const freeLimit = isSubmit ? EXECUTION_ALLOWANCE.freeSubmitsPerDay : EXECUTION_ALLOWANCE.freeRunsPerDay;
  const xpCost = isSubmit ? EXECUTION_ALLOWANCE.submitXpCost : EXECUTION_ALLOWANCE.runXpCost;
  const currentCount = isSubmit ? (user.dailyUsage.submits || 0) : (user.dailyUsage.runs || 0);

  let xpSpent = 0;
  if (currentCount >= freeLimit) {
    const balance = user.xp ?? 0;
    if (balance < xpCost) {
      return {
        allowed: false,
        xpCost,
        currentXp: balance,
        message: `Free daily ${kind} limit (${freeLimit}/day) reached. You need ${xpCost} XP to ${kind} more today (solve problems to earn XP).`,
      };
    }
    user.xp = balance - xpCost;
    xpSpent = xpCost;
  }

  if (isSubmit) {
    user.dailyUsage.submits = currentCount + 1;
  } else {
    user.dailyUsage.runs = currentCount + 1;
  }

  return {
    allowed: true,
    xpSpent,
    currentXp: user.xp ?? 0,
    remainingFreeRuns: Math.max(0, EXECUTION_ALLOWANCE.freeRunsPerDay - (user.dailyUsage.runs || 0)),
    remainingFreeSubmits: Math.max(0, EXECUTION_ALLOWANCE.freeSubmitsPerDay - (user.dailyUsage.submits || 0)),
  };
};
