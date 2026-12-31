import { Tag } from '../models/tag.js';

export const DEFAULT_TAGS = [
  { name: 'array', description: 'Array data structure and indexing techniques', color: '#10b981' },
  { name: 'string', description: 'String processing and character manipulation', color: '#06b6d4' },
  { name: 'graph', description: 'Graph representations, traversal, and shortest paths', color: '#8b5cf6' },
  { name: 'tree', description: 'Binary trees, BSTs, and hierarchical structures', color: '#22c55e' },
  { name: 'dp', description: 'Dynamic Programming, memoization, and tabulation', color: '#f59e0b' },
  { name: 'sorting', description: 'Sorting algorithms and order statistics', color: '#ec4899' },
  { name: 'math', description: 'Number theory, algebra, and combinatorics', color: '#3b82f6' },
  { name: 'linkedlist', description: 'Singly, doubly, and circular linked lists', color: '#14b8a6' },
  { name: 'searching', description: 'Linear, binary, and ternary search patterns', color: '#6366f1' },
  { name: 'hash-table', description: 'Hash maps, frequency tables, and sets', color: '#eab308' },
  { name: 'two-pointers', description: 'Two pointers and fast/slow pointer algorithms', color: '#0ea5e9' },
  { name: 'stack', description: 'LIFO stacks and monotonic stack patterns', color: '#a855f7' },
  { name: 'queue', description: 'FIFO queues and double-ended queues (deque)', color: '#d946ef' },
  { name: 'heap', description: 'Priority queues, min-heaps, and max-heaps', color: '#f97316' },
  { name: 'recursion', description: 'Recursive divide-and-conquer and backtracking', color: '#ef4444' },
  { name: 'greedy', description: 'Greedy choice property and local optimizations', color: '#84cc16' },
  { name: 'bit-manipulation', description: 'Bitwise operations, masks, and XOR tricks', color: '#64748b' },
  { name: 'sliding-window', description: 'Fixed and variable sized sliding window patterns', color: '#0284c7' },
  { name: 'trie', description: 'Prefix trees for efficient retrieval', color: '#7c3aed' },
];

export async function seedDefaultTags() {
  try {
    const count = await Tag.countDocuments();
    if (count === 0) {
      await Tag.insertMany(DEFAULT_TAGS);
      console.log(`[TAG SEEDER] Seeded ${DEFAULT_TAGS.length} default algorithmic tags.`);
    }
  } catch (err) {
    console.error('[TAG SEEDER] Error seeding default tags:', err.message);
  }
}
