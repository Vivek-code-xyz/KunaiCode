import { resolveType } from './types.js';

const JS_PRELUDE = `
class ListNode {
  constructor(val = 0, next = null) {
    this.val = val;
    this.next = next;
  }
}

class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

function _kunaiBuildList(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return null;
  const dummy = new ListNode(0);
  let cur = dummy;
  for (const v of arr) {
    cur.next = new ListNode(v);
    cur = cur.next;
  }
  return dummy.next;
}

function _kunaiDumpList(node) {
  const out = [];
  const seen = new Set();
  while (node) {
    if (seen.has(node)) throw new Error('Cycle detected in returned ListNode');
    seen.add(node);
    out.push(node.val);
    node = node.next;
  }
  return out;
}

function _kunaiBuildTree(arr) {
  if (!Array.isArray(arr) || arr.length === 0 || arr[0] === null) return null;
  const root = new TreeNode(arr[0]);
  const q = [root];
  let i = 1;
  while (q.length && i < arr.length) {
    const node = q.shift();
    if (i < arr.length && arr[i] !== null) {
      node.left = new TreeNode(arr[i]);
      q.push(node.left);
    }
    i++;
    if (i < arr.length && arr[i] !== null) {
      node.right = new TreeNode(arr[i]);
      q.push(node.right);
    }
    i++;
  }
  return root;
}

function _kunaiDumpTree(root) {
  if (!root) return [];
  const out = [];
  const q = [root];
  while (q.length) {
    const node = q.shift();
    if (!node) {
      out.push(null);
    } else {
      out.push(node.val);
      q.push(node.left);
      q.push(node.right);
    }
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}
`;

export const JavaScriptGenerator = {
  language: 'javascript',

  validateCode(userCode) {
    if (/\bprocess\.exit\s*\(/.test(userCode)) {
      return {
        valid: false,
        error: "Calling 'process.exit' is not allowed in Solution code.",
      };
    }
    return { valid: true };
  },

  genStub(spec) {
    const { className = 'Solution', isClass, functionName, params = [], returns = 'void', methods = [] } = spec.signature;
    if (isClass) {
      const ctorParams = params.map((p) => p.name).join(', ');
      const methodBlocks = methods.map((m) => `    ${m.name}(${(m.params || []).map((p) => p.name).join(', ')}) {\n        \n    }`);
      return [`class ${className} {`, `    constructor(${ctorParams}) {`, `        `, `    }`, ...methodBlocks, `}`].join('\n');
    }

    const jsdocParams = params
      .map((p) => `     * @param {${resolveType(p.type, 'javascript')}} ${p.name}`)
      .join('\n');
    const jsdocReturn = `     * @return {${resolveType(returns, 'javascript')}}`;
    const paramNames = params.map((p) => p.name).join(', ');

    return [
      `class ${className} {`,
      `    /**`,
      jsdocParams,
      jsdocReturn,
      `     */`,
      `    ${functionName}(${paramNames}) {`,
      `        `,
      `    }`,
      `}`,
    ].join('\n');
  },

  genPrelude() {
    return JS_PRELUDE + '\n';
  },

  genDriver(spec, nonce) {
    const { className = 'Solution', isClass, functionName, params = [], returns = 'void', mutates } = spec.signature;

    if (isClass) {
      return [
        ``,
        `(() => {`,
        `  try {`,
        `    const _raw = require('fs').readFileSync(0, 'utf8');`,
        `    if (!_raw.trim()) return;`,
        `    const { operations: _ops, args: _args } = JSON.parse(_raw);`,
        `    const _obj = new ${className}(..._args[0]);`,
        `    const _out = [null];`,
        `    for (let _i = 1; _i < _ops.length; _i++) {`,
        `      const _res = _obj[_ops[_i]](..._args[_i]);`,
        `      _out.push(_res === undefined ? null : _res);`,
        `    }`,
        `    process.stdout.write('\\n@@KUNAI:${nonce}@@' + JSON.stringify(_out) + '\\n');`,
        `  } catch (_e) {`,
        `    process.stderr.write('Driver Exception: ' + (_e && _e.message ? _e.message : String(_e)) + '\\n');`,
        `    process.exit(1);`,
        `  }`,
        `})();`,
        ``,
      ].join('\n');
    }

    const extractions = params
      .map((p) => {
        if (p.type === 'ListNode') return `  const _arg_${p.name} = _kunaiBuildList(_data["${p.name}"]);`;
        if (p.type === 'TreeNode') return `  const _arg_${p.name} = _kunaiBuildTree(_data["${p.name}"]);`;
        return `  const _arg_${p.name} = _data["${p.name}"];`;
      })
      .join('\n');

    const callArgs = params.map((p) => `_arg_${p.name}`).join(', ');

    const serializeValue = (varName, typeStr) => {
      if (typeStr === 'ListNode') return `_kunaiDumpList(${varName})`;
      if (typeStr === 'TreeNode') return `_kunaiDumpTree(${varName})`;
      return varName;
    };

    let callAndSerialize = '';
    if (returns === 'void' && mutates) {
      const mutParam = params.find((p) => p.name === mutates);
      callAndSerialize = `  _sol.${functionName}(${callArgs});\n  const _out = ${serializeValue(`_arg_${mutates}`, mutParam?.type)};`;
    } else if (returns === 'void') {
      callAndSerialize = `  _sol.${functionName}(${callArgs});\n  const _out = null;`;
    } else {
      callAndSerialize = `  const _res = _sol.${functionName}(${callArgs});\n  const _out = ${serializeValue('_res', returns)};`;
    }

    return [
      ``,
      `(() => {`,
      `  try {`,
      `    const _fs = require('fs');`,
      `    const _raw = _fs.readFileSync(0, 'utf8');`,
      `    if (!_raw.trim()) return;`,
      `    const _data = JSON.parse(_raw);`,
      extractions,
      `    const _sol = new ${className}();`,
      callAndSerialize,
      `    process.stdout.write('\\n@@KUNAI:${nonce}@@' + JSON.stringify(_out) + '\\n');`,
      `  } catch (_e) {`,
      `    process.stderr.write('Driver Exception: ' + (_e && _e.message ? _e.message : String(_e)) + '\\n');`,
      `    process.exit(1);`,
      `  }`,
      `})();`,
      ``,
    ].join('\n');
  },

  buildSource(spec, userCode, nonce) {
    const prelude = this.genPrelude(spec);
    return `${prelude}${userCode}\n${this.genDriver(spec, nonce)}`;
  },

  remapCompileErrors(errorStr, preludeLineCount = 74) {
    if (!errorStr) return '';
    return errorStr.replace(/(?:main\.js|\/[^\s:]+):(\d+)(?::(\d+))?/g, (_, lineNum, col) => {
      const userLine = Math.max(1, parseInt(lineNum, 10) - preludeLineCount);
      return col ? `Line ${userLine}:${col}` : `Line ${userLine}`;
    });
  },
};
