/**
 * Utility functions to sanitize code, testcase inputs, and expected outputs
 * before persistence and judge dispatch.
 */

/**
 * Normalizes testcase inputs or stdin for compiler/runtime understanding.
 * Unescapes literal \n, \t, \r\n into real whitespace characters,
 * normalizes CRLF to LF, and strips spurious carriage returns.
 * If input is an object or primitive (function problem), returns as-is.
 */
export function cleanJudgeInput(str) {
  if (str === null || str === undefined) return '';
  if (typeof str !== 'string') return str;
  return str
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

/**
 * Normalizes expected output: unescapes whitespace sequences and trims trailing
 * line whitespace/terminal newlines while preserving structural content.
 * If output is an object, array, or primitive (function problem), returns as-is.
 */
export function cleanJudgeOutput(str) {
  if (str === null || str === undefined) return '';
  if (typeof str !== 'string') return str;
  return cleanJudgeInput(str)
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

/**
 * Sanitizes user or reference source code before execution:
 * - Strips UTF-8 Byte Order Mark (\uFEFF)
 * - Converts non-breaking spaces (\u00A0) to standard spaces
 * - Normalizes Windows CRLF (\r\n) and legacy CR (\r) to standard LF (\n)
 * - Unescapes literal \n and \t ONLY if code is a stringified single-line snippet (has \\n but no real \n)
 */
export function cleanJudgeCode(code) {
  if (typeof code !== 'string') return '';
  let clean = code
    .replace(/\uFEFF/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  // If code was stringified (contains literal \n but no actual newline character)
  if (clean.includes('\\n') && !clean.includes('\n')) {
    clean = clean.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
  }

  return clean;
}

/**
 * Sanitizes all code and testcase fields in a problem creation/update payload.
 */
export function sanitizeProblemPayload(body) {
  if (!body || typeof body !== 'object') return body;

  const sanitized = { ...body };

  if (sanitized.tags != null) {
    if (Array.isArray(sanitized.tags)) {
      sanitized.tags = [...new Set(sanitized.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))].slice(0, 5);
    } else if (typeof sanitized.tags === 'string') {
      sanitized.tags = [...new Set(sanitized.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 5);
    }
  }

  if (Array.isArray(sanitized.visibleTestCases)) {
    sanitized.visibleTestCases = sanitized.visibleTestCases.map((tc) => ({
      ...tc,
      input: cleanJudgeInput(tc.input),
      output: cleanJudgeOutput(tc.output),
      explaination: typeof tc.explaination === 'string' ? tc.explaination.trim() : tc.explaination,
    }));
  }

  if (Array.isArray(sanitized.hiddenTestCases)) {
    sanitized.hiddenTestCases = sanitized.hiddenTestCases.map((tc) => ({
      ...tc,
      input: cleanJudgeInput(tc.input),
      output: cleanJudgeOutput(tc.output),
    }));
  }

  if (Array.isArray(sanitized.startCode)) {
    sanitized.startCode = sanitized.startCode.map((sc) => ({
      ...sc,
      initialCode: cleanJudgeCode(sc.initialCode),
    }));
  }

  if (Array.isArray(sanitized.referenceCode)) {
    sanitized.referenceCode = sanitized.referenceCode.map((rc) => ({
      ...rc,
      completeCode: cleanJudgeCode(rc.completeCode),
    }));
  }

  return sanitized;
}
