import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanJudgeInput,
  cleanJudgeOutput,
  cleanJudgeCode,
  sanitizeProblemPayload,
} from '../src/utils/codeSanitizer.js';

describe('codeSanitizer (BackEnd)', () => {
  it('cleanJudgeInput converts literal \\n, \\t, and Windows CRLF to standard LF and tabs', () => {
    // Literal \n in input (e.g. "5\n1 2 3 4 5")
    const rawInput = '5\\n1 2 3 4 5';
    assert.equal(cleanJudgeInput(rawInput), '5\n1 2 3 4 5');

    // Literal \t in input
    const tabInput = '10\\t20';
    assert.equal(cleanJudgeInput(tabInput), '10\t20');

    // Windows CRLF
    const crlfInput = 'hello\r\nworld\r\n';
    assert.equal(cleanJudgeInput(crlfInput), 'hello\nworld\n');

    // Non-string fallback
    assert.equal(cleanJudgeInput(null), '');
    assert.equal(cleanJudgeInput(undefined), '');
  });

  it('cleanJudgeOutput normalizes whitespace and trims trailing line spaces and terminal empty lines', () => {
    const rawOutput = '42\\n  \r\n';
    assert.equal(cleanJudgeOutput(rawOutput), '42');

    const multiLine = '10  \\n20  \\n30';
    assert.equal(cleanJudgeOutput(multiLine), '10\n20\n30');
  });

  it('cleanJudgeCode removes BOM and non-breaking spaces and normalizes CRLF', () => {
    const dirtyCode = '\uFEFFconst\u00A0x\u00A0=\u00A010;\r\nconsole.log(x);\r\n';
    const cleaned = cleanJudgeCode(dirtyCode);
    assert.equal(cleaned, 'const x = 10;\nconsole.log(x);\n');
    assert.ok(!cleaned.includes('\uFEFF'));
    assert.ok(!cleaned.includes('\u00A0'));
    assert.ok(!cleaned.includes('\r'));
  });

  it('cleanJudgeCode unescapes stringified single-line code without real newlines', () => {
    const stringifiedCode = 'import sys\\ndef main():\\n\\tprint("hello")\\n';
    const cleaned = cleanJudgeCode(stringifiedCode);
    assert.equal(cleaned, 'import sys\ndef main():\n\tprint("hello")\n');
  });

  it('cleanJudgeCode preserves legitimate string literals in multiline code', () => {
    const multilineCode = '#include <iostream>\nusing namespace std;\nint main() {\n  cout << "\\n";\n  return 0;\n}';
    const cleaned = cleanJudgeCode(multilineCode);
    assert.equal(cleaned, multilineCode);
    assert.ok(cleaned.includes('"\\n"'));
  });

  it('sanitizeProblemPayload cleans all testcases and code blocks', () => {
    const rawPayload = {
      title: 'Sum Problem',
      visibleTestCases: [
        { input: '1\\n2', output: '3\\n', explaination: ' 1 + 2 = 3 ' },
      ],
      hiddenTestCases: [
        { input: '10\\t20', output: '30\r\n' },
      ],
      startCode: [
        { language: 'python', initialCode: '\uFEFFdef solve():\r\n    pass\r\n' },
      ],
      referenceCode: [
        { language: 'python', completeCode: '\u00A0print(3)\r\n' },
      ],
    };

    const sanitized = sanitizeProblemPayload(rawPayload);

    assert.equal(sanitized.visibleTestCases[0].input, '1\n2');
    assert.equal(sanitized.visibleTestCases[0].output, '3');
    assert.equal(sanitized.visibleTestCases[0].explaination, '1 + 2 = 3');

    assert.equal(sanitized.hiddenTestCases[0].input, '10\t20');
    assert.equal(sanitized.hiddenTestCases[0].output, '30');

    assert.equal(sanitized.startCode[0].initialCode, 'def solve():\n    pass\n');
    assert.equal(sanitized.referenceCode[0].completeCode, ' print(3)\n');
  });
});
