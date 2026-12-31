import mongoose from 'mongoose';

const { Schema } = mongoose;

const discussionPostSchema = new Schema(
    {
        problemId: {
            type: Schema.Types.ObjectId,
            ref: 'problem',
            required: true,
            index: true
        },
        author: {
            type: Schema.Types.ObjectId,
            ref: 'user',
            required: true
        },
        title: {
            type: String,
            required: true,
            trim: true,
            minLength: 3,
            maxLength: 150
        },
        content: {
            type: String,
            required: true // Markdown string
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
        ],
        commentCount: {
            type: Number,
            default: 0
        }
    },
    { timestamps: true }
);

export const DiscussionPost = mongoose.model('DiscussionPost', discussionPostSchema);
