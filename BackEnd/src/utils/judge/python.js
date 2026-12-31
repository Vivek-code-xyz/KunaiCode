import { resolveType } from './types.js';

const PYTHON_NODE_HELPERS = `
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def _kunai_build_list(arr):
    if not arr:
        return None
    dummy = ListNode(0)
    cur = dummy
    for x in arr:
        cur.next = ListNode(x)
        cur = cur.next
    return dummy.next

def _kunai_dump_list(node):
    out = []
    seen = set()
    while node is not None:
        if id(node) in seen:
            raise ValueError("Cycle detected in returned ListNode")
        seen.add(id(node))
        out.append(node.val)
        node = node.next
    return out

def _kunai_build_tree(arr):
    if not arr or arr[0] is None:
        return None
    from collections import deque
    root = TreeNode(arr[0])
    q = deque([root])
    i = 1
    while q and i < len(arr):
        node = q.popleft()
        if i < len(arr) and arr[i] is not None:
            node.left = TreeNode(arr[i])
            q.append(node.left)
        i += 1
        if i < len(arr) and arr[i] is not None:
            node.right = TreeNode(arr[i])
            q.append(node.right)
        i += 1
    return root

def _kunai_dump_tree(root):
    if root is None:
        return []
    from collections import deque
    out = []
    q = deque([root])
    while q:
        node = q.popleft()
        if node is None:
            out.append(None)
        else:
            out.append(node.val)
            q.append(node.left)
            q.append(node.right)
    while out and out[-1] is None:
        out.pop()
    return out
`;

export const PythonGenerator = {
  language: 'python',

  validateCode(userCode) {
    if (/if\s+__name__\s*==\s*['"]__main__['"]|def\s+main\s*\(/.test(userCode)) {
      return {
        valid: false,
        error: "Defining '__main__' or 'main' is not allowed in Solution code.",
      };
    }
    return { valid: true };
  },

  genStub(spec) {
    const { className = 'Solution', isClass, functionName, params = [], returns = 'void', methods = [] } = spec.signature;
    if (isClass) {
      const ctorParams = ['self', ...params.map((p) => `${p.name}: ${resolveType(p.type, 'python')}`)].join(', ');
      const methodBlocks = methods.map((m) => {
        const mParams = ['self', ...(m.params || []).map((p) => `${p.name}: ${resolveType(p.type, 'python')}`)].join(', ');
        return `    def ${m.name}(${mParams}) -> ${resolveType(m.returns || 'void', 'python')}:\n        pass`;
      });
      return [`from typing import List, Optional`, ``, `class ${className}:`, `    def __init__(${ctorParams}):`, `        pass`, ...methodBlocks].join('\n');
    }

    const returnType = resolveType(returns, 'python');
    const paramList = [
      'self',
      ...params.map((p) => `${p.name}: ${resolveType(p.type, 'python')}`),
    ].join(', ');

    return [
      `from typing import List, Optional`,
      ``,
      `class ${className}:`,
      `    def ${functionName}(${paramList}) -> ${returnType}:`,
      `        pass`,
    ].join('\n');
  },

  genPrelude() {
    return [
      `import sys`,
      `import json`,
      `import math`,
      `from typing import List, Optional, Dict, Set, Any`,
      PYTHON_NODE_HELPERS,
      ``,
    ].join('\n');
  },

  genDriver(spec, nonce) {
    const { className = 'Solution', isClass, functionName, params = [], returns = 'void', mutates } = spec.signature;

    if (isClass) {
      return [
        ``,
        `if __name__ == '__main__':`,
        `    try:`,
        `        _raw = sys.stdin.read()`,
        `        if not _raw.strip():`,
        `            sys.exit(0)`,
        `        _data = json.loads(_raw)`,
        `        _ops, _args = _data["operations"], _data["args"]`,
        `        _obj = ${className}(*_args[0])`,
        `        _out = [None]`,
        `        for _op, _a in zip(_ops[1:], _args[1:]):`,
        `            _out.append(getattr(_obj, _op)(*_a))`,
        `        print(f"\\n@@KUNAI:${nonce}@@" + json.dumps(_out, separators=(',', ':')) + "\\n", end="")`,
        `    except Exception as _e:`,
        `        sys.stderr.write(f"Driver Exception: {str(_e)}\\n")`,
        `        sys.exit(1)`,
        ``,
      ].join('\n');
    }

    const extractions = params
      .map((p) => {
        if (p.type === 'ListNode') return `        _arg_${p.name} = _kunai_build_list(_data["${p.name}"])`;
        if (p.type === 'TreeNode') return `        _arg_${p.name} = _kunai_build_tree(_data["${p.name}"])`;
        return `        _arg_${p.name} = _data["${p.name}"]`;
      })
      .join('\n');

    const callArgs = params.map((p) => `_arg_${p.name}`).join(', ');

    const serializeValue = (varName, typeStr) => {
      if (typeStr === 'ListNode') return `_kunai_dump_list(${varName})`;
      if (typeStr === 'TreeNode') return `_kunai_dump_tree(${varName})`;
      return varName;
    };

    let callAndSerialize = '';
    if (returns === 'void' && mutates) {
      const mutParam = params.find((p) => p.name === mutates);
      callAndSerialize = `        _sol.${functionName}(${callArgs})\n        _out = ${serializeValue(`_arg_${mutates}`, mutParam?.type)}`;
    } else if (returns === 'void') {
      callAndSerialize = `        _sol.${functionName}(${callArgs})\n        _out = None`;
    } else {
      callAndSerialize = `        _res = _sol.${functionName}(${callArgs})\n        _out = ${serializeValue('_res', returns)}`;
    }

    return [
      ``,
      `if __name__ == '__main__':`,
      `    try:`,
      `        _raw = sys.stdin.read()`,
      `        if not _raw.strip():`,
      `            sys.exit(0)`,
      `        _data = json.loads(_raw)`,
      extractions,
      `        _sol = ${className}()`,
      callAndSerialize,
      `        print(f"\\n@@KUNAI:${nonce}@@" + json.dumps(_out, separators=(',', ':')) + "\\n", end="")`,
      `    except Exception as _e:`,
      `        sys.stderr.write(f"Driver Exception: {str(_e)}\\n")`,
      `        sys.exit(1)`,
      ``,
    ].join('\n');
  },

  buildSource(spec, userCode, nonce) {
    const prelude = this.genPrelude(spec);
    return `${prelude}${userCode}\n${this.genDriver(spec, nonce)}`;
  },

  remapCompileErrors(errorStr, preludeLineCount = 67) {
    if (!errorStr) return '';
    return errorStr.replace(/File "(?:main\.py|.*?)", line (\d+)/g, (_, lineNum) => {
      const userLine = Math.max(1, parseInt(lineNum, 10) - preludeLineCount);
      return `Line ${userLine}`;
    });
  },
};
