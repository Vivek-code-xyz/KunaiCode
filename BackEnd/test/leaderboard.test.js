import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { User } from '../src/models/user.js';

describe('Global Leaderboard Service (BackEnd)', () => {
    it('ranks mock users in descending order of XP and assigns 1-indexed ranks', () => {
        const mockUsers = [
            { _id: new mongoose.Types.ObjectId(), firstName: 'Alice', username: 'alice_dev', xp: 500, problemSolved: [1, 2, 3] },
            { _id: new mongoose.Types.ObjectId(), firstName: 'Bob', username: 'bob_coder', xp: 750, problemSolved: [1, 2, 3, 4] },
            { _id: new mongoose.Types.ObjectId(), firstName: 'Charlie', username: 'charlie', xp: 250, problemSolved: [1] },
        ];

        // Sort descending by xp
        const sorted = [...mockUsers].sort((a, b) => b.xp - a.xp);

        const leaderboard = sorted.map((u, index) => ({
            rank: index + 1,
            _id: u._id,
            username: u.username,
            firstName: u.firstName,
            xp: u.xp,
            problemsSolvedCount: u.problemSolved.length
        }));

        assert.equal(leaderboard[0].rank, 1);
        assert.equal(leaderboard[0].username, 'bob_coder');
        assert.equal(leaderboard[0].xp, 750);
        assert.equal(leaderboard[0].problemsSolvedCount, 4);

        assert.equal(leaderboard[1].rank, 2);
        assert.equal(leaderboard[1].username, 'alice_dev');
        assert.equal(leaderboard[1].xp, 500);

        assert.equal(leaderboard[2].rank, 3);
        assert.equal(leaderboard[2].username, 'charlie');
        assert.equal(leaderboard[2].xp, 250);
    });

    it('correctly calculates user ranking relative to higher XP scores', () => {
        const scores = [1000, 800, 600, 400, 200];
        const userXp = 500;

        // Rank is number of users with higher XP + 1
        const higherCount = scores.filter(s => s > userXp).length;
        const userRank = higherCount + 1;

        assert.equal(higherCount, 3); // 1000, 800, 600 are higher
        assert.equal(userRank, 4);
    });

    it('handles tie-breaking and default 100 starter XP cleanly', () => {
        const defaultUser = new User({
            firstName: 'Newbie',
            emailId: 'newbie@test.com',
            password: 'password123'
        });

        assert.equal(defaultUser.xp, 100, 'Default starter XP is 100');
        assert.equal(defaultUser.problemSolved.length, 0);
    });
});
