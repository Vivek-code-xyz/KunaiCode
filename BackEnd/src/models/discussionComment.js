import mongoose from 'mongoose';

const { Schema } = mongoose;

const discussionCommentSchema = new Schema(
    {
        postId: {
            type: Schema.Types.ObjectId,
            ref: 'DiscussionPost',
            required: true,
            index: true
        },
        author: {
            type: Schema.Types.ObjectId,
            ref: 'user',
            required: true
        },
        content: {
            type: String,
            required: true,
            trim: true,
            maxLength: 2000
        },
        likes: [
            {
                type: Schema.Types.ObjectId,
                ref: 'user'
            }
        ],
        dislikes: [
            {
                type: Schema.Types.ObjectId,
                ref: 'user'
            }
        ]
    },
    { timestamps: true }
);

export const DiscussionComment = mongoose.model('DiscussionComment', discussionCommentSchema);
