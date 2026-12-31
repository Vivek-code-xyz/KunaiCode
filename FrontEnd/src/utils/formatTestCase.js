/**
 * Formats testcase input and output for LeetCode-style function problems
 * while preserving standard string display for legacy stdio problems.
 */

export function formatTestCaseInput(input, kind = 'stdio') {
  if (input === null || input === undefined) return '';

  if (kind === 'function' && typeof input === 'object') {
    return Object.entries(input)
      .map(([key, value]) => `${key} = ${JSON.stringify(value)}`)
      .join(', ');
  }

  if (typeof input === 'object') {
    return JSON.stringify(input);
  }

  return String(input);
}

export function formatTestCaseOutput(output) {
  if (output === null || output === undefined) return '';

  if (typeof output === 'object') {
    return JSON.stringify(output);
  }

  return String(output);
}
