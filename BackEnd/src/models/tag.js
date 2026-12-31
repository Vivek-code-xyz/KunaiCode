import mongoose, { Schema } from 'mongoose';

const tagSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    color: {
      type: String,
      default: '#10b981',
      trim: true,
    },
  },
  { timestamps: true }
);

export const Tag = mongoose.model('tag', tagSchema);
