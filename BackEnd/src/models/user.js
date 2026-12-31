import mongoose from "mongoose";

const { Schema } = mongoose;

const userSchema = new Schema({
    clerkId: {
        type: String,
        unique: true,
        sparse: true
    },
    firstName: {
        type: String,
        required: true,
        trim: true,
        minLength: 2,
        maxLength: 30
    },
    lastName: {
        type: String,
        trim: true,
        maxLength: 30,
        default: ""
    },
    emailId: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
        immutable: true
    },
    username: {
        type: String,
        unique: true,
        sparse: true, // Allows null/undefined until chosen on profile
        trim: true,
        minLength: 3,
        maxLength: 25
    },
    bio: {
        type: String,
        maxLength: 250,
        default: ""
    },
    avatar: {
        type: String,
        default: ""
    },
    banner: {
        type: String,
        default: ""
    },
    location: {
        type: String,
        default: "India"
    },
    githubUrl: {
        type: String,
        default: ""
    },
    websiteUrl: {
        type: String,
        default: ""
    },
    education: {
        degree: { type: String, default: "B.Tech in Computer Science and Engineering" },
        institution: { type: String, default: "XYZ University" },
        fieldOfStudy: { type: String, default: "Computer Science" },
        startYear: { type: String, default: "2023" },
        endYear: { type: String, default: "2027 (Expected)" }
    },
    customTags: {
        type: [String],
        default: ["DSA", "Web Dev", "AI/ML", "Open Source", "Cricket", "Anime"]
    },
    isVerified: {
        type: Boolean,
        default: true
    },
    xp: {
        type: Number,
        default: 100 // Starting bonus XP upon email verification
    },
    dailyUsage: {
        date: { type: String, default: null },
        runs: { type: Number, default: 0 },
        submits: { type: Number, default: 0 }
    },
    unlockedProblems: [
        {
            problemId: {
                type: Schema.Types.ObjectId,
                ref: 'problem'
            },
            unlockedAI: {
                type: Boolean,
                default: false
            },
            unlockedSolution: {
                type: Boolean,
                default: false
            },
            unlockedEditorial: {
                type: Boolean,
                default: false
            }
        }
    ],
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user',
    },
    problemSolved: {
        type: [{
            type: Schema.Types.ObjectId,
            ref: 'problem'
        }],
        default: []
    },
    password: {
        type: String,
        required: false
    }
}, { timestamps: true });

export const User = mongoose.model('user', userSchema);
