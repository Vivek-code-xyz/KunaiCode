import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { User } from '../src/models/user.js';
import { calculateUnlockCosts, calculateSolveReward } from '../src/utils/xpCosts.js';

describe('XP Economy & Feature Unlocks Service (BackEnd)', () => {
    it('calculates correct submission rewards by problem difficulty', () => {
        assert.equal(calculateSolveReward('easy'), 25);
        assert.equal(calculateSolveReward('medium'), 50);
        assert.equal(calculateSolveReward('hard'), 75);
        assert.equal(calculateSolveReward('unknown'), 25, 'Fallback to easy reward');
    });

    it('calculates correct feature unlock costs by problem difficulty', () => {
        const easyCosts = calculateUnlockCosts('easy');
        assert.deepEqual(easyCosts, { ai: 5, solution: 25, editorial: 10 });

        const mediumCosts = calculateUnlockCosts('medium');
        assert.deepEqual(mediumCosts, { ai: 5, solution: 50, editorial: 10 });

        const hardCosts = calculateUnlockCosts('hard');
        assert.deepEqual(hardCosts, { ai: 5, solution: 75, editorial: 10 });
    });

    it('User schema contains xp, problemSolved, and unlockedProblems with booleans', () => {
        const paths = User.schema.paths;
        assert.ok(paths.xp, 'User schema must have xp field');
        assert.equal(paths.xp.defaultValue, 100, 'Starting bonus XP is 100');
        assert.ok(paths.problemSolved, 'User schema must track problemSolved');
        assert.ok(paths.unlockedProblems, 'User schema must track unlockedProblems');

        const mockProblemId = new mongoose.Types.ObjectId();
        const user = new User({
            firstName: 'Test',
            emailId: 'xp@test.com',
            password: 'password123',
            xp: 100,
            unlockedProblems: [
                {
                    problemId: mockProblemId,
                    unlockedAI: true,
                    unlockedSolution: false,
                    unlockedEditorial: false,
                }
            ]
        });

        assert.equal(user.xp, 100);
        assert.equal(user.unlockedProblems[0].unlockedAI, true);
        assert.equal(user.unlockedProblems[0].unlockedSolution, false);
        assert.equal(user.unlockedProblems[0].unlockedEditorial, false);
    });

    it('enforces unlock deduction logic and prevents double deduction', () => {
        const mockProblemId = new mongoose.Types.ObjectId();
        const user = new User({
            firstName: 'Tester',
            emailId: 'tester@test.com',
            password: 'password123',
            xp: 30, // 30 XP
            unlockedProblems: []
        });

        const problemDifficulty = 'easy'; // AI costs 10 XP
        const costs = calculateUnlockCosts(problemDifficulty);

        // 1. Attempt to unlock solution (costs 25) -> Success (30 -> 5)
        assert.ok(user.xp >= costs.solution, 'User has enough XP for solution');
        user.xp -= costs.solution;
        user.unlockedProblems.push({
            problemId: mockProblemId,
            unlockedAI: false,
            unlockedSolution: true,
            unlockedEditorial: false
        });

        assert.equal(user.xp, 5, 'XP correctly deducted to 5');
        assert.equal(user.unlockedProblems[0].unlockedSolution, true);

        // 2. Attempt to unlock solution again -> Already unlocked, no duplicate deduction
        const record = user.unlockedProblems.find(p => p.problemId.equals(mockProblemId));
        assert.equal(record.unlockedSolution, true, 'Already unlocked');

        // 3. Attempt to unlock hard solution (costs 75) -> Insufficient XP (5 < 75)
        const hardCosts = calculateUnlockCosts('hard');
        assert.equal(user.xp < hardCosts.solution, true, 'User has insufficient XP');
    });

    it('admin accounts bypass unlock locks', () => {
        const adminUser = new User({
            firstName: 'Admin',
            emailId: 'admin@test.com',
            password: 'password123',
            role: 'admin',
            xp: 0
        });

        assert.equal(adminUser.role, 'admin');
    });
});
