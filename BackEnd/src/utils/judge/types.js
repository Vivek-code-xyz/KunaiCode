/**
 * Unified Type Vocabulary mapping table for function-style problems.
 * Single source of truth across all supported languages.
 */

export const TYPE_MAP = {
  int: { cpp: 'int', python: 'int', java: 'int', javascript: 'number' },
  long: { cpp: 'long long', python: 'int', java: 'long', javascript: 'number' },
  double: { cpp: 'double', python: 'float', java: 'double', javascript: 'number' },
  bool: { cpp: 'bool', python: 'bool', java: 'boolean', javascript: 'boolean' },
  string: { cpp: 'string', python: 'str', java: 'String', javascript: 'string' },
  char: { cpp: 'char', python: 'str', java: 'char', javascript: 'string' },
  void: { cpp: 'void', python: 'None', java: 'void', javascript: 'void' },
  ListNode: { cpp: 'ListNode*', python: 'Optional[ListNode]', java: 'ListNode', javascript: 'ListNode' },
  TreeNode: { cpp: 'TreeNode*', python: 'Optional[TreeNode]', java: 'TreeNode', javascript: 'TreeNode' },
};

export function resolveType(typeStr, lang) {
  if (!typeStr) return '';
  const trimmed = typeStr.trim();

  if (trimmed.endsWith('[][]')) {
    const base = trimmed.slice(0, -4).trim();
    const resolvedBase = resolveType(base, lang);
    if (lang === 'cpp') return `vector<vector<${resolvedBase}>>`;
    if (lang === 'python') return `List[List[${resolvedBase}]]`;
    return `${resolvedBase}[][]`;
  }

  if (trimmed.endsWith('[]')) {
    const base = trimmed.slice(0, -2).trim();
    const resolvedBase = resolveType(base, lang);
    if (lang === 'cpp') return `vector<${resolvedBase}>`;
    if (lang === 'python') return `List[${resolvedBase}]`;
    return `${resolvedBase}[]`;
  }

  const mapped = TYPE_MAP[trimmed];
  if (!mapped) {
    throw new Error(`Unsupported type '${trimmed}' in type vocabulary`);
  }
  return mapped[lang] || trimmed;
}
