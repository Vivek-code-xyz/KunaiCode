import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolveType } from '../src/utils/judge/types.js';
import { PythonGenerator } from '../src/utils/judge/python.js';
import { JavaScriptGenerator } from '../src/utils/judge/javascript.js';
import { JavaGenerator } from '../src/utils/judge/java.js';
import { CppGenerator } from '../src/utils/judge/cpp.js';
import {
  extractFunctionResult,
  compareFunctionOutput,
} from '../src/utils/judge/functionHarness.js';
import { generateStartCodeForProblem } from '../src/utils/stubGenerator.js';

function runJsSource(source, stdinJson) {
  const res = spawnSync('node', ['-e', source], {
    input: JSON.stringify(stdinJson),
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, `JS failed: ${res.stderr}`);
  return res.stdout;
}

function runPythonSource(source, stdinJson) {
  const pyCmd =
    process.platform === 'win32' &&
    fs.existsSync('C:\\Users\\khasi\\AppData\\Local\\Programs\\Python\\Python313\\python.exe')
      ? 'C:\\Users\\khasi\\AppData\\Local\\Programs\\Python\\Python313\\python.exe'
      : 'python3';
  const res = spawnSync(pyCmd, ['-c', source], {
    input: JSON.stringify(stdinJson),
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, `Python failed: ${res.stderr}`);
  return res.stdout;
}

function runJavaSource(source, stdinJson) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kunai-java-'));
  try {
    fs.writeFileSync(path.join(dir, 'Main.java'), source, 'utf8');
    execFileSync('javac', ['Main.java'], { cwd: dir, encoding: 'utf8' });
    const res = spawnSync('java', ['Main'], {
      cwd: dir,
      input: JSON.stringify(stdinJson),
      encoding: 'utf8',
    });
    assert.equal(res.status, 0, `Java failed: ${res.stderr}`);
    return res.stdout;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe('Function Problems Phase 2 (Java, JS, ListNode, TreeNode, Modes, Mutates)', () => {
  it('resolves ListNode and TreeNode types across all 4 languages', () => {
    assert.equal(resolveType('ListNode', 'cpp'), 'ListNode*');
    assert.equal(resolveType('ListNode', 'python'), 'Optional[ListNode]');
    assert.equal(resolveType('ListNode', 'java'), 'ListNode');
    assert.equal(resolveType('ListNode', 'javascript'), 'ListNode');

    assert.equal(resolveType('TreeNode', 'cpp'), 'TreeNode*');
    assert.equal(resolveType('TreeNode', 'python'), 'Optional[TreeNode]');
    assert.equal(resolveType('TreeNode', 'java'), 'TreeNode');
    assert.equal(resolveType('TreeNode', 'javascript'), 'TreeNode');
  });

  it('generates stubs for all 4 languages', () => {
    const stubs = generateStartCodeForProblem({
      className: 'Solution',
      functionName: 'reverseList',
      params: [{ name: 'head', type: 'ListNode' }],
      returns: 'ListNode',
    });
    assert.equal(stubs.length, 4);
    assert.ok(stubs.some((s) => s.language === 'java' && s.initialCode.includes('public ListNode reverseList(ListNode head)')));
    assert.ok(stubs.some((s) => s.language === 'javascript' && s.initialCode.includes('reverseList(head)')));
  });

  it('supports unordered and float compare modes', () => {
    assert.equal(
      compareFunctionOutput([2, 0, 1], [0, 1, 2], { mode: 'unordered' }).matches,
      true
    );
    assert.equal(
      compareFunctionOutput([['bat'], ['nat', 'tan'], ['ate', 'eat', 'tea']], [['tea', 'eat', 'ate'], ['tan', 'nat'], ['bat']], { mode: 'unordered' }).matches,
      true
    );
    assert.equal(
      compareFunctionOutput(3.14159, 3.14158, { mode: 'float', epsilon: 1e-4 }).matches,
      true
    );
    assert.equal(
      compareFunctionOutput(3.14, 3.20, { mode: 'float', epsilon: 1e-4 }).matches,
      false
    );
  });

  it('executes ListNode reverseList end-to-end in Python, JavaScript, and Java', () => {
    const spec = {
      signature: {
        className: 'Solution',
        functionName: 'reverseList',
        params: [{ name: 'head', type: 'ListNode' }],
        returns: 'ListNode',
      },
    };
    const nonce = 'testnonce1234';

    // Python
    const pyCode = `
class Solution:
    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
        prev = None
        curr = head
        while curr:
            nxt = curr.next
            curr.next = prev
            prev = curr
            curr = nxt
        return prev
`;
    const pyOut = runPythonSource(PythonGenerator.buildSource(spec, pyCode, nonce), { head: [1, 2, 3, 4] });
    assert.deepEqual(extractFunctionResult(pyOut, nonce).actualOutput, [4, 3, 2, 1]);

    // JavaScript
    const jsCode = `
class Solution {
  reverseList(head) {
    let prev = null, curr = head;
    while (curr) {
      const nxt = curr.next;
      curr.next = prev;
      prev = curr;
      curr = nxt;
    }
    return prev;
  }
}
`;
    const jsOut = runJsSource(JavaScriptGenerator.buildSource(spec, jsCode, nonce), { head: [1, 2, 3, 4] });
    assert.deepEqual(extractFunctionResult(jsOut, nonce).actualOutput, [4, 3, 2, 1]);

    // Java (including public class Solution + user import hoisting)
    const javaCode = `
import java.util.Stack;
public class Solution {
    public ListNode reverseList(ListNode head) {
        ListNode prev = null, curr = head;
        while (curr != null) {
            ListNode nxt = curr.next;
            curr.next = prev;
            prev = curr;
            curr = nxt;
        }
        return prev;
    }
}
`;
    const javaOut = runJavaSource(JavaGenerator.buildSource(spec, javaCode, nonce), { head: [1, 2, 3, 4] });
    assert.deepEqual(extractFunctionResult(javaOut, nonce).actualOutput, [4, 3, 2, 1]);
  });

  it('executes TreeNode invertTree with nulls end-to-end in Python, JavaScript, and Java', () => {
    const spec = {
      signature: {
        className: 'Solution',
        functionName: 'invertTree',
        params: [{ name: 'root', type: 'TreeNode' }],
        returns: 'TreeNode',
      },
    };
    const nonce = 'tree9988';

    const pyCode = `
class Solution:
    def invertTree(self, root: Optional[TreeNode]) -> Optional[TreeNode]:
        if not root:
            return None
        root.left, root.right = self.invertTree(root.right), self.invertTree(root.left)
        return root
`;
    const pyOut = runPythonSource(PythonGenerator.buildSource(spec, pyCode, nonce), { root: [4, 2, 7, 1, null, 6, 9] });
    assert.deepEqual(extractFunctionResult(pyOut, nonce).actualOutput, [4, 7, 2, 9, 6, null, 1]);

    const jsCode = `
class Solution {
  invertTree(root) {
    if (!root) return null;
    const l = this.invertTree(root.right);
    const r = this.invertTree(root.left);
    root.left = l;
    root.right = r;
    return root;
  }
}
`;
    const jsOut = runJsSource(JavaScriptGenerator.buildSource(spec, jsCode, nonce), { root: [4, 2, 7, 1, null, 6, 9] });
    assert.deepEqual(extractFunctionResult(jsOut, nonce).actualOutput, [4, 7, 2, 9, 6, null, 1]);

    const javaCode = `
class Solution {
    public TreeNode invertTree(TreeNode root) {
        if (root == null) return null;
        TreeNode l = invertTree(root.right);
        TreeNode r = invertTree(root.left);
        root.left = l;
        root.right = r;
        return root;
    }
}
`;
    const javaOut = runJavaSource(JavaGenerator.buildSource(spec, javaCode, nonce), { root: [4, 2, 7, 1, null, 6, 9] });
    assert.deepEqual(extractFunctionResult(javaOut, nonce).actualOutput, [4, 7, 2, 9, 6, null, 1]);
  });

  it('supports in-place mutation (mutates param when returns === void)', () => {
    const spec = {
      signature: {
        className: 'Solution',
        functionName: 'reverseArray',
        params: [{ name: 'nums', type: 'int[]' }],
        returns: 'void',
        mutates: 'nums',
      },
    };
    const nonce = 'mut7766';

    const pyCode = `
class Solution:
    def reverseArray(self, nums: List[int]) -> None:
        nums.reverse()
`;
    const pyOut = runPythonSource(PythonGenerator.buildSource(spec, pyCode, nonce), { nums: [1, 2, 3] });
    assert.deepEqual(extractFunctionResult(pyOut, nonce).actualOutput, [3, 2, 1]);

    const jsCode = `
class Solution {
  reverseArray(nums) {
    nums.reverse();
  }
}
`;
    const jsOut = runJsSource(JavaScriptGenerator.buildSource(spec, jsCode, nonce), { nums: [1, 2, 3] });
    assert.deepEqual(extractFunctionResult(jsOut, nonce).actualOutput, [3, 2, 1]);

    const javaCode = `
class Solution {
    public void reverseArray(int[] nums) {
        int l = 0, r = nums.length - 1;
        while (l < r) {
            int t = nums[l];
            nums[l++] = nums[r];
            nums[r--] = t;
        }
    }
}
`;
    const javaOut = runJavaSource(JavaGenerator.buildSource(spec, javaCode, nonce), { nums: [1, 2, 3] });
    assert.deepEqual(extractFunctionResult(javaOut, nonce).actualOutput, [3, 2, 1]);

    // Verify C++ generator also emits mutates readback
    const cppSource = CppGenerator.buildSource(spec, 'class Solution { public: void reverseArray(vector<int>& nums) { reverse(nums.begin(), nums.end()); } };', nonce);
    assert.match(cppSource, /kunai_json::to_json\(arg_nums\)/);
  });
});
