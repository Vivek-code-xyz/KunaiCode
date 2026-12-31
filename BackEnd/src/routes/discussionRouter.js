import express from 'express';
import {
    getProblemDiscussions,
    createProblemDiscussion,
    getPostComments,
    createPostComment,
    voteDiscussionPost,
    voteDiscussionComment
} from '../Controllers/discussionController.js';
import VarifyTokenMW from '../middleware/validateToken.js';

export const discussionRouter = express.Router();

discussionRouter.use(VarifyTokenMW);

// Problem Posts
discussionRouter.get('/problem/:problemId', getProblemDiscussions);
discussionRouter.post('/problem/:problemId', createProblemDiscussion);

// Post Comments
discussionRouter.get('/post/:postId/comments', getPostComments);
discussionRouter.post('/post/:postId/comments', createPostComment);

// Voting
discussionRouter.post('/post/:postId/vote', voteDiscussionPost);
discussionRouter.post('/comment/:commentId/vote', voteDiscussionComment);
