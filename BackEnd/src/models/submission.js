import mongoose from "mongoose";
import { Schema } from "mongoose";

const submissionSchema = new Schema({
    userId:{
        type:Schema.Types.ObjectId,
        ref:'user',
        required:true
    },
    problemId:{
        type:Schema.Types.ObjectId,
        ref:'problem',
        required:true
    },
    code:{
        type:String,
        required:true
    },
    language:{
        type:String,
        required:true,
        enum:['javascript','cpp','java','c','python']
    },
    status:{
        type:String,
        enum:['pending','wrong','error','accepted'],
        default:'pending'
    },
    runtime:{
        type:Number,
        default:0
    },
    memory:{
        type:Number,
        default:0
    },
    errorMessage:{
        type:String,
        default:''
    },
    testCasesPassed:{
        type:Number,
        default:0
    },
    testCasesTotal:{
        type:Number,
        default:0
    },
    verdict:{
        type:String,
        default:'Pending'
    },
    testCaseResults:[{
        index: Number,
        status: String,
        executionTimeMs: Number,
        input: Schema.Types.Mixed,
        expectedOutput: Schema.Types.Mixed,
        actualOutput: Schema.Types.Mixed,
        stdout: String,
        error: String
    }]
},{timestamps:true})

submissionSchema.index({userId:1,problemId:1})
submissionSchema.index({userId:1,createdAt:-1})
submissionSchema.index({problemId:1,status:1,runtime:1})
submissionSchema.index({userId:1,status:1})

export const Submission = mongoose.model('submission',submissionSchema)