import mongoose, {Schema} from 'mongoose'

const problemschema = new Schema({
    problemNumber:{
        type:Number,
        unique:true,
        sparse:true,
        min:1
    },
    title:{
        type:String,
        required:true
    },
    description:{
        type:String,
        required:true
    },
    difficulty:{
        type:String,
        enum : ['easy','medium','hard'],
        required:true
    },
    tags: {
        type: [String],
        required: true,
        validate: [
            (val) => Array.isArray(val) && val.length >= 1 && val.length <= 5,
            'Problem must have between 1 and 5 tags'
        ],
        set: (val) => {
            if (Array.isArray(val)) {
                return [...new Set(val.map(t => String(t).trim().toLowerCase()).filter(Boolean))].slice(0, 5);
            }
            if (typeof val === 'string') {
                return [...new Set(val.split(',').map(t => t.trim().toLowerCase()).filter(Boolean))].slice(0, 5);
            }
            return [];
        }
    },
    kind: {
        type: String,
        enum: ['stdio', 'function'],
        default: 'stdio'
    },
    signature: {
        className: {
            type: String,
            default: 'Solution'
        },
        isClass: {
            type: Boolean,
            default: false
        },
        functionName: {
            type: String
        },
        params: [{
            name: { type: String },
            type: { type: String }
        }],
        returns: {
            type: String
        },
        mutates: {
            type: String,
            default: null
        },
        methods: [{
            name: { type: String },
            params: [{ name: { type: String }, type: { type: String } }],
            returns: { type: String }
        }]
    },
    compare: {
        mode: {
            type: String,
            enum: ['exact', 'unordered', 'float', 'checker'],
            default: 'exact'
        },
        epsilon: {
            type: Number
        },
        checkerCode: {
            type: String
        }
    },
    visibleTestCases:[{
        input:{
            type: Schema.Types.Mixed,
            default: ''
        },
        output:{
            type: Schema.Types.Mixed,
            default: ''
        },
        explaination:{
            type:String,
            default: ''
        }
    }],
    hiddenTestCases:[{
        input:{
            type: Schema.Types.Mixed,
            default: ''
        },
        output:{
            type: Schema.Types.Mixed,
            default: ''
        }
    }],

    startCode:[
        {
            language:{
                type:String,
                required:true
            },
            initialCode:{
                type:String,
                required:true
            }

        }
    ],
    referenceCode:[{
            language:{
                type:String,
                required:true
            },
            completeCode:{
                type:String,
                required:true
            }

        }],
    problemCreater:{
        type:Schema.Types.ObjectId,
        ref:'user',
        required:true
    },
    videoUrl: {
        type: String
    },
    videoDescription: {
        type: String,
        maxlength: 500
    },
    editorialContent: {
        type: String,
        default: ''
    },
    editorialLinks: [
        {
            title: { type: String, trim: true },
            url: { type: String, trim: true }
        }
    ],
    dailyChallengeDate: {
        type: String,
        default: null,
        index: true
    }
    
},{timestamps:true})


export const Problem = mongoose.model('problem',problemschema)
