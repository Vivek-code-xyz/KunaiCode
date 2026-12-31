import mongoose from 'mongoose';

const { Schema } = mongoose;

const problemNoteSchema = new Schema(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'user',
            required: true,
            index: true
        },
        problemId: {
            type: Schema.Types.ObjectId,
            ref: 'problem',
            required: true,
            index: true
        },
        content: {
            type: String,
            default: ""
        }
    },
    { timestamps: true }
);

// Enforce unique compound index so a user only has one note per problem
problemNoteSchema.index({ userId: 1, problemId: 1 }, { unique: true });

export const ProblemNote = mongoose.model('ProblemNote', problemNoteSchema);
