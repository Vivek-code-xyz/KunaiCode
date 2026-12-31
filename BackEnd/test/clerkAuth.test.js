import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { User } from '../src/models/user.js';
import { findOrProvisionClerkUser } from '../src/middleware/validateToken.js';

describe('Clerk Auth & MongoDB User Linking (BackEnd)', () => {
  it('User schema supports clerkId and optional password', () => {
    const paths = User.schema.paths;
    assert.ok(paths.clerkId, 'User schema must have clerkId');
    assert.equal(paths.password.isRequired, false, 'Password should be optional for Clerk users');
  });

  it('links existing MongoDB user by emailId without overwriting XP or solved problems', async () => {
    const existing = {
      _id: new mongoose.Types.ObjectId(),
      firstName: 'Vivek',
      emailId: 'vivek@example.com',
      xp: 250,
      problemSolved: [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()],
      isVerified: false,
      saveCalled: false,
      async save() {
        this.saveCalled = true;
        return this;
      },
    };

    const origFindOne = User.findOne;
    User.findOne = async (query) => {
      if (query.clerkId) return null;
      if (query.emailId === 'vivek@example.com') return existing;
      return null;
    };

    const mockClerkClient = {
      users: {
        async getUser() {
          return {
            primaryEmailAddressId: 'em_1',
            emailAddresses: [{ id: 'em_1', emailAddress: 'vivek@example.com' }],
            firstName: 'Vivek',
            lastName: 'Khasiya',
            imageUrl: 'https://img.clerk.com/avatar.png',
          };
        },
      },
    };

    try {
      const linked = await findOrProvisionClerkUser('user_clerk_123', mockClerkClient);
      assert.equal(linked.clerkId, 'user_clerk_123');
      assert.equal(linked.xp, 250);
      assert.equal(linked.problemSolved.length, 2);
      assert.equal(linked.isVerified, true);
      assert.equal(linked.saveCalled, true);
    } finally {
      User.findOne = origFindOne;
    }
  });
});
