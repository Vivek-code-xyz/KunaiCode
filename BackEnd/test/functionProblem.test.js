import { describe, it } from 'node:test';
import assert from 'node:assert';
import { cleanJudgeInput, cleanJudgeOutput } from '../src/utils/codeSanitizer.js';
import { generateStartCodeForProblem } from '../src/utils/stubGenerator.js';
import { Problem } from '../src/models/problem.js';

describe('Function Problem Support (BackEnd)', () => {
  it('cleanJudgeInput and cleanJudgeOutput preserve object and array structures', () => {
    const inputObj = { nums: [2, 7, 11, 15], target: 9 };
    const outputArr = [0, 1];

    assert.deepStrictEqual(cleanJudgeInput(inputObj), inputObj);
    assert.deepStrictEqual(cleanJudgeOutput(outputArr), outputArr);
    assert.strictEqual(cleanJudgeInput('hello\\nworld'), 'hello\nworld');
    assert.strictEqual(cleanJudgeOutput('hello \\n'), 'hello');
  });

  it('generates starter code stubs from signature for python and cpp', () => {
    const signature = {
      className: 'Solution',
      functionName: 'twoSum',
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'target', type: 'int' },
      ],
      returns: 'int[]',
    };

    const stubs = generateStartCodeForProblem(signature);
    assert.strictEqual(stubs.length, 4);

    const pyStub = stubs.find((s) => s.language === 'python');
    assert.ok(pyStub);
    assert.match(pyStub.initialCode, /def twoSum\(self, nums: List\[int\], target: int\) -> List\[int\]:/);

    const cppStub = stubs.find((s) => s.language === 'cpp');
    assert.ok(cppStub);
    assert.match(cppStub.initialCode, /vector<int> twoSum\(vector<int>& nums, int target\)/);
  });

  it('Problem schema validates function problem with signature and compare config', () => {
    const doc = new Problem({
      title: 'Two Sum Function',
      description: 'Find two sum indices',
      difficulty: 'easy',
      tags: ['arrays'],
      kind: 'function',
      signature: {
        className: 'Solution',
        functionName: 'twoSum',
        params: [
          { name: 'nums', type: 'int[]' },
          { name: 'target', type: 'int' },
        ],
        returns: 'int[]',
      },
      compare: {
        mode: 'exact',
      },
      visibleTestCases: [
        {
          input: { nums: [2, 7], target: 9 },
          output: [0, 1],
          explaination: '2 + 7 = 9',
        },
      ],
      hiddenTestCases: [
        {
          input: { nums: [3, 3], target: 6 },
          output: [0, 1],
        },
      ],
      startCode: [
        { language: 'python', initialCode: 'pass' },
      ],
      referenceCode: [
        { language: 'python', completeCode: 'pass' },
      ],
      problemCreater: '507f191e810c19729de860ea',
    });

    const err = doc.validateSync();
    assert.strictEqual(err, undefined);
    assert.strictEqual(doc.kind, 'function');
    assert.strictEqual(doc.signature.functionName, 'twoSum');
    assert.deepStrictEqual(doc.visibleTestCases[0].input, { nums: [2, 7], target: 9 });
    assert.deepStrictEqual(doc.visibleTestCases[0].output, [0, 1]);
  });
});
