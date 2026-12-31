import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { Tag } from '../src/models/tag.js';
import { Problem } from '../src/models/problem.js';
import { getTags, createTag, updateTag, deleteTag } from '../src/Controllers/tagController.js';

describe('Dynamic Tag System (BackEnd)', () => {
  let originalTagFind = Tag.find;
  let originalTagFindOne = Tag.findOne;
  let originalTagFindById = Tag.findById;
  let originalTagCreate = Tag.create;
  let originalTagFindByIdAndDelete = Tag.findByIdAndDelete;
  let originalProblemAggregate = Problem.aggregate;
  let originalProblemUpdateMany = Problem.updateMany;

  before(() => {
    // Save originals
  });

  after(() => {
    Tag.find = originalTagFind;
    Tag.findOne = originalTagFindOne;
    Tag.findById = originalTagFindById;
    Tag.create = originalTagCreate;
    Tag.findByIdAndDelete = originalTagFindByIdAndDelete;
    Problem.aggregate = originalProblemAggregate;
    Problem.updateMany = originalProblemUpdateMany;
  });

  function createMockRes() {
    return {
      statusCode: null,
      data: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.data = payload;
        return this;
      },
    };
  }

  it('getTags returns enriched tags with problem usage counts', async () => {
    Tag.find = () => ({
      sort: async () => [
        { _id: 'tag-1', name: 'dp', description: 'Dynamic Programming', color: '#f59e0b', createdAt: new Date() },
        { _id: 'tag-2', name: 'array', description: 'Array data structure', color: '#10b981', createdAt: new Date() },
      ],
    });

    Problem.aggregate = async () => [
      { _id: 'dp', count: 5 },
      { _id: 'array', count: 12 },
    ];

    const req = {};
    const res = createMockRes();

    await getTags(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.data.length, 2);
    assert.equal(res.data[0].problemCount, 5);
    assert.equal(res.data[1].problemCount, 12);
  });

  it('createTag rejects non-admin users with 403', async () => {
    const req = {
      result: { _id: 'user-1', role: 'user' },
      body: { name: 'sliding-window' },
    };
    const res = createMockRes();

    await createTag(req, res);

    assert.equal(res.statusCode, 403);
    assert.ok(res.data.error.includes('Admin access required'));
  });

  it('createTag accepts admin user and creates new tag with lowercase normalized name', async () => {
    Tag.findOne = async () => null;
    Tag.create = async (doc) => ({
      ...doc,
      _id: 'tag-new',
      toObject: () => ({ ...doc, _id: 'tag-new' }),
    });

    const req = {
      result: { _id: 'admin-1', role: 'admin' },
      body: { name: 'Sliding Window', description: 'Window technique', color: '#0284c7' },
    };
    const res = createMockRes();

    await createTag(req, res);

    assert.equal(res.statusCode, 201);
    assert.equal(res.data.tag.name, 'sliding-window');
    assert.equal(res.data.tag.problemCount, 0);
  });

  it('updateTag updates tag name and cascades rename to matching problems', async () => {
    let updatedProblemFilter = null;
    let updatedProblemSet = null;

    Tag.findById = async () => ({
      _id: 'tag-1',
      name: 'old-tag',
      description: 'Old desc',
      color: '#10b981',
      save: async () => {},
    });
    Tag.findOne = async () => null;

    Problem.updateMany = async (filter, update) => {
      updatedProblemFilter = filter;
      updatedProblemSet = update;
      return { modifiedCount: 3 };
    };

    const req = {
      result: { _id: 'admin-1', role: 'admin' },
      params: { id: 'tag-1' },
      body: { name: 'new-tag', description: 'Updated desc' },
    };
    const res = createMockRes();

    await updateTag(req, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(updatedProblemFilter, { tags: 'old-tag' });
    assert.deepEqual(updatedProblemSet, { $set: { 'tags.$': 'new-tag' } });
  });

  it('deleteTag pulls tag from problems and deletes tag document', async () => {
    let pulledTagFilter = null;
    let pulledTagUpdate = null;
    let deletedTagId = null;

    Tag.findById = async () => ({ _id: 'tag-del', name: 'deprecated-tag' });
    Tag.findByIdAndDelete = async (id) => {
      deletedTagId = id;
      return true;
    };

    Problem.updateMany = async (filter, update) => {
      pulledTagFilter = filter;
      pulledTagUpdate = update;
      return { modifiedCount: 2 };
    };

    const req = {
      result: { _id: 'admin-1', role: 'admin' },
      params: { id: 'tag-del' },
    };
    const res = createMockRes();

    await deleteTag(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(deletedTagId, 'tag-del');
    assert.deepEqual(pulledTagFilter, { tags: 'deprecated-tag' });
    assert.deepEqual(pulledTagUpdate, { $pull: { tags: 'deprecated-tag' } });
  });

  it('Problem schema accepts 1 to 5 tags and normalizes strings to arrays', () => {
    const prob = new Problem({
      title: 'Tag Test',
      description: 'Testing tags',
      difficulty: 'easy',
      tags: 'Array, Math, DP',
      visibleTestCases: [{ input: '1', output: '1', explaination: 'same' }],
      hiddenTestCases: [{ input: '2', output: '2' }],
      startCode: [{ language: 'python', initialCode: 'pass' }],
      referenceCode: [{ language: 'python', completeCode: 'pass' }],
      problemCreater: '507f191e810c19729de860ea',
    });

    assert.ok(Array.isArray(prob.tags));
    assert.deepEqual(prob.tags, ['array', 'math', 'dp']);
    assert.equal(prob.tags.length, 3);
  });
});
