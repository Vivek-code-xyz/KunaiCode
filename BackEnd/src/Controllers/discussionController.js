import { DiscussionPost } from '../models/discussionPost.js';
import { DiscussionComment } from '../models/discussionComment.js';
import { getIO } from '../config/socket.js';

function formatPost(post, currentUserId) {
    const postObj = post.toObject ? post.toObject() : post;
    const userIdStr = currentUserId ? currentUserId.toString() : null;

    const userLiked = postObj.likes?.some((id) => id.toString() === userIdStr) || false;
    const userDisliked = postObj.dislikes?.some((id) => id.toString() === userIdStr) || false;

    return {
        ...postObj,
        likeCount: postObj.likes?.length || 0,
        dislikeCount: postObj.dislikes?.length || 0,
        userLiked,
        userDisliked
    };
}

function formatComment(comment, currentUserId) {
    const commentObj = comment.toObject ? comment.toObject() : comment;
    const userIdStr = currentUserId ? currentUserId.toString() : null;

    const userLiked = commentObj.likes?.some((id) => id.toString() === userIdStr) || false;
    const userDisliked = commentObj.dislikes?.some((id) => id.toString() === userIdStr) || false;

    return {
        ...commentObj,
        likeCount: commentObj.likes?.length || 0,
        dislikeCount: commentObj.dislikes?.length || 0,
        userLiked,
        userDisliked
    };
}

/**
 * GET /problem/:problemId/discussions
 */
export async function getProblemDiscussions(req, res) {
    try {
        const { problemId } = req.params;
        const currentUserId = req.result?._id;

        const posts = await DiscussionPost.find({ problemId })
            .sort({ createdAt: -1 })
            .populate('author', 'firstName lastName username avatar');

        const formattedPosts = posts.map((p) => formatPost(p, currentUserId));

        res.status(200).json(formattedPosts);
    } catch (e) {
        console.error("Get Discussions Error:", e);
        res.status(500).json({ message: e.message || "Failed to retrieve discussions" });
    }
}

/**
 * POST /problem/:problemId/discussions
 */
export async function createProblemDiscussion(req, res) {
    try {
        const { problemId } = req.params;
        const author = req.result._id;
        const { title, content } = req.body;

        if (!title || title.trim().length < 3 || title.trim().length > 150) {
            return res.status(400).json({ message: "Title must be between 3 and 150 characters" });
        }

        if (!content || !content.trim()) {
            return res.status(400).json({ message: "Content cannot be empty" });
        }

        const newPost = await DiscussionPost.create({
            problemId,
            author,
            title: title.trim(),
            content: content.trim()
        });

        const populatedPost = await DiscussionPost.findById(newPost._id)
            .populate('author', 'firstName lastName username avatar');

        const formatted = formatPost(populatedPost, author);

        // Broadcast to problem discussion room via Socket.IO
        const io = getIO();
        if (io) {
            io.to(`problem_${problemId}`).emit('new_post', formatted);
        }

        res.status(201).json(formatted);
    } catch (e) {
        console.error("Create Discussion Error:", e);
        res.status(500).json({ message: e.message || "Failed to create discussion" });
    }
}

/**
 * GET /problem/discussions/:postId/comments
 */
export async function getPostComments(req, res) {
    try {
        const { postId } = req.params;
        const currentUserId = req.result?._id;

        const comments = await DiscussionComment.find({ postId })
            .sort({ createdAt: 1 })
            .populate('author', 'firstName lastName username avatar');

        const formattedComments = comments.map((c) => formatComment(c, currentUserId));

        res.status(200).json(formattedComments);
    } catch (e) {
        console.error("Get Comments Error:", e);
        res.status(500).json({ message: e.message || "Failed to retrieve comments" });
    }
}

/**
 * POST /problem/discussions/:postId/comments
 */
export async function createPostComment(req, res) {
    try {
        const { postId } = req.params;
        const author = req.result._id;
        const { content } = req.body;

        if (!content || !content.trim() || content.trim().length > 2000) {
            return res.status(400).json({ message: "Comment must be between 1 and 2000 characters" });
        }

        const post = await DiscussionPost.findById(postId);
        if (!post) {
            return res.status(404).json({ message: "Discussion post not found" });
        }

        const comment = await DiscussionComment.create({
            postId,
            author,
            content: content.trim()
        });

        post.commentCount = (post.commentCount || 0) + 1;
        await post.save();

        const populatedComment = await DiscussionComment.findById(comment._id)
            .populate('author', 'firstName lastName username avatar');

        const formatted = formatComment(populatedComment, author);

        // Broadcast to problem room
        const io = getIO();
        if (io) {
            io.to(`problem_${post.problemId}`).emit('new_comment', {
                postId,
                comment: formatted,
                commentCount: post.commentCount
            });
        }

        res.status(201).json(formatted);
    } catch (e) {
        console.error("Create Comment Error:", e);
        res.status(500).json({ message: e.message || "Failed to post comment" });
    }
}

/**
 * POST /problem/discussions/:postId/vote
 */
export async function voteDiscussionPost(req, res) {
    try {
        const { postId } = req.params;
        const userId = req.result._id;
        const { voteType } = req.body; // 'like' | 'dislike'

        const post = await DiscussionPost.findById(postId);
        if (!post) {
            return res.status(404).json({ message: "Discussion post not found" });
        }

        const userIdStr = userId.toString();
        const likedIndex = post.likes.findIndex((id) => id.toString() === userIdStr);
        const dislikedIndex = post.dislikes.findIndex((id) => id.toString() === userIdStr);

        if (voteType === 'like') {
            if (likedIndex > -1) {
                // Toggle off like
                post.likes.splice(likedIndex, 1);
            } else {
                // Add like, remove dislike if exists
                if (dislikedIndex > -1) post.dislikes.splice(dislikedIndex, 1);
                post.likes.push(userId);
            }
        } else if (voteType === 'dislike') {
            if (dislikedIndex > -1) {
                // Toggle off dislike
                post.dislikes.splice(dislikedIndex, 1);
            } else {
                // Add dislike, remove like if exists
                if (likedIndex > -1) post.likes.splice(likedIndex, 1);
                post.dislikes.push(userId);
            }
        }

        await post.save();

        const formatted = formatPost(post, userId);

        // Broadcast vote tally to room
        const io = getIO();
        if (io) {
            io.to(`problem_${post.problemId}`).emit('post_vote_updated', {
                postId,
                likeCount: formatted.likeCount,
                dislikeCount: formatted.dislikeCount
            });
        }

        res.status(200).json(formatted);
    } catch (e) {
        console.error("Vote Post Error:", e);
        res.status(500).json({ message: e.message || "Failed to process vote" });
    }
}

/**
 * POST /problem/discussions/comments/:commentId/vote
 */
export async function voteDiscussionComment(req, res) {
    try {
        const { commentId } = req.params;
        const userId = req.result._id;
        const { voteType } = req.body;

        const comment = await DiscussionComment.findById(commentId);
        if (!comment) {
            return res.status(404).json({ message: "Comment not found" });
        }

        const userIdStr = userId.toString();
        const likedIndex = comment.likes.findIndex((id) => id.toString() === userIdStr);
        const dislikedIndex = comment.dislikes.findIndex((id) => id.toString() === userIdStr);

        if (voteType === 'like') {
            if (likedIndex > -1) {
                comment.likes.splice(likedIndex, 1);
            } else {
                if (dislikedIndex > -1) comment.dislikes.splice(dislikedIndex, 1);
                comment.likes.push(userId);
            }
        } else if (voteType === 'dislike') {
            if (dislikedIndex > -1) {
                comment.dislikes.splice(dislikedIndex, 1);
            } else {
                if (likedIndex > -1) comment.likes.splice(likedIndex, 1);
                comment.dislikes.push(userId);
            }
        }

        await comment.save();

        const formatted = formatComment(comment, userId);

        res.status(200).json(formatted);
    } catch (e) {
        console.error("Vote Comment Error:", e);
        res.status(500).json({ message: e.message || "Failed to process vote" });
    }
}
