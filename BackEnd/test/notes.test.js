import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { ProblemNote } from '../src/models/problemNote.js';

describe('Problem Notes Service (BackEnd)', () => {
    it('ProblemNote schema contains required userId, problemId, and content fields', () => {
        const schemaPaths = ProblemNote.schema.paths;

        assert.ok(schemaPaths.userId, 'userId must exist on ProblemNote schema');
        assert.ok(schemaPaths.problemId, 'problemId must exist on ProblemNote schema');
        assert.ok(schemaPaths.content, 'content must exist on ProblemNote schema');
    });

    it('ProblemNote schema defines unique compound index on userId and problemId', () => {
        const indexes = ProblemNote.schema.indexes();
        const compoundIndex = indexes.find(
            ([fields, options]) => fields.userId === 1 && fields.problemId === 1 && options?.unique === true
        );

        assert.ok(compoundIndex, 'Compound unique index on { userId: 1, problemId: 1 } must exist');
    });

    it('instantiates valid ProblemNote document without errors', () => {
        const mockUserId = new mongoose.Types.ObjectId();
        const mockProblemId = new mongoose.Types.ObjectId();

        const doc = new ProblemNote({
            userId: mockUserId,
            problemId: mockProblemId,
            content: 'Use two pointers for optimal O(N) time complexity'
        });

        assert.equal(doc.content, 'Use two pointers for optimal O(N) time complexity');
        assert.equal(doc.userId.toString(), mockUserId.toString());
        assert.equal(doc.problemId.toString(), mockProblemId.toString());
    });
});
