import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { DiscussionPost } from '../src/models/discussionPost.js';
import { DiscussionComment } from '../src/models/discussionComment.js';

describe('Discussions & Real-Time Models (BackEnd)', () => {
    it('DiscussionPost schema has required fields', () => {
        const paths = DiscussionPost.schema.paths;
        assert.ok(paths.problemId, 'problemId must exist on DiscussionPost');
        assert.ok(paths.author, 'author must exist on DiscussionPost');
        assert.ok(paths.title, 'title must exist on DiscussionPost');
        assert.ok(paths.content, 'content must exist on DiscussionPost');
        assert.ok(paths.likes, 'likes must exist on DiscussionPost');
        assert.ok(paths.dislikes, 'dislikes must exist on DiscussionPost');
    });

    it('DiscussionComment schema has required fields', () => {
        const paths = DiscussionComment.schema.paths;
        assert.ok(paths.postId, 'postId must exist on DiscussionComment');
        assert.ok(paths.author, 'author must exist on DiscussionComment');
        assert.ok(paths.content, 'content must exist on DiscussionComment');
    });

    it('toggles post likes and dislikes correctly', () => {
        const mockUserId1 = new mongoose.Types.ObjectId();
        const mockUserId2 = new mongoose.Types.ObjectId();

        const post = new DiscussionPost({
            problemId: new mongoose.Types.ObjectId(),
            author: mockUserId1,
            title: 'Optimal Two-Pointer Solution',
            content: 'Here is how to solve it in O(N)...'
        });

        // 1. User 1 likes post
        post.likes.push(mockUserId1);
        assert.equal(post.likes.length, 1);
        assert.equal(post.dislikes.length, 0);

        // 2. User 1 toggles like off
        const u1Index = post.likes.findIndex((id) => id.equals(mockUserId1));
        if (u1Index > -1) post.likes.splice(u1Index, 1);
        assert.equal(post.likes.length, 0);

        // 3. User 2 dislikes post
        post.dislikes.push(mockUserId2);
        assert.equal(post.dislikes.length, 1);

        // 4. User 2 switches vote to like
        const u2DislikeIndex = post.dislikes.findIndex((id) => id.equals(mockUserId2));
        if (u2DislikeIndex > -1) post.dislikes.splice(u2DislikeIndex, 1);
        post.likes.push(mockUserId2);

        assert.equal(post.likes.length, 1);
        assert.equal(post.dislikes.length, 0);
    });
});
