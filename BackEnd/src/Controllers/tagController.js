import { Tag } from '../models/tag.js';
import { Problem } from '../models/problem.js';

export const getTags = async (req, res) => {
  try {
    const tags = await Tag.find({}).sort({ name: 1 });

    // Aggregate problem counts per tag
    let countMap = {};
    try {
      const counts = await Problem.aggregate([
        { $unwind: '$tags' },
        { $group: { _id: { $toLower: '$tags' }, count: { $sum: 1 } } },
      ]);
      counts.forEach((c) => {
        if (c._id) countMap[c._id] = c.count;
      });
    } catch (aggErr) {
      console.warn('Tag count aggregation warning:', aggErr.message);
    }

    const enrichedTags = tags.map((t) => ({
      _id: t._id,
      name: t.name,
      description: t.description || '',
      color: t.color || '#10b981',
      problemCount: countMap[t.name.toLowerCase()] || 0,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    }));

    res.status(200).json(enrichedTags);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tags: ' + err.message });
  }
};

export const createTag = async (req, res) => {
  try {
    if (req.result?.role !== 'admin') {
      return res.status(403).json({ error: 'Permission denied: Admin access required' });
    }

    let { name, description = '', color = '#10b981' } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Tag name is required' });
    }

    name = name.trim().toLowerCase().replace(/\s+/g, '-');
    if (!/^[a-z0-9-]+$/.test(name)) {
      return res.status(400).json({ error: 'Tag name may only contain letters, numbers, and hyphens' });
    }

    const existing = await Tag.findOne({ name });
    if (existing) {
      return res.status(409).json({ error: `Tag "${name}" already exists` });
    }

    const newTag = await Tag.create({ name, description, color });
    res.status(201).json({
      message: 'Tag created successfully',
      tag: { ...newTag.toObject(), problemCount: 0 },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create tag: ' + err.message });
  }
};

export const updateTag = async (req, res) => {
  try {
    if (req.result?.role !== 'admin') {
      return res.status(403).json({ error: 'Permission denied: Admin access required' });
    }

    const { id } = req.params;
    let { name, description, color } = req.body;

    const tag = await Tag.findById(id);
    if (!tag) {
      return res.status(404).json({ error: 'Tag not found' });
    }

    const oldName = tag.name;

    if (name && typeof name === 'string') {
      name = name.trim().toLowerCase().replace(/\s+/g, '-');
      if (!/^[a-z0-9-]+$/.test(name)) {
        return res.status(400).json({ error: 'Tag name may only contain letters, numbers, and hyphens' });
      }

      if (name !== oldName) {
        const existing = await Tag.findOne({ name });
        if (existing) {
          return res.status(409).json({ error: `Tag "${name}" already exists` });
        }
        tag.name = name;

        // Cascade rename to all problems using this tag
        await Problem.updateMany({ tags: oldName }, { $set: { 'tags.$': name } });
      }
    }

    if (description !== undefined) tag.description = description;
    if (color !== undefined) tag.color = color;

    await tag.save();

    res.status(200).json({
      message: 'Tag updated successfully',
      tag,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update tag: ' + err.message });
  }
};

export const deleteTag = async (req, res) => {
  try {
    if (req.result?.role !== 'admin') {
      return res.status(403).json({ error: 'Permission denied: Admin access required' });
    }

    const { id } = req.params;
    const tag = await Tag.findById(id);
    if (!tag) {
      return res.status(404).json({ error: 'Tag not found' });
    }

    const tagName = tag.name;

    // Pull this tag from all problems
    await Problem.updateMany({ tags: tagName }, { $pull: { tags: tagName } });

    await Tag.findByIdAndDelete(id);

    res.status(200).json({
      message: `Tag "${tagName}" deleted successfully`,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete tag: ' + err.message });
  }
};
