import crypto from 'crypto';
import vm from 'vm';

export function generateNonce() {
  return crypto.randomBytes(8).toString('hex');
}

export function extractFunctionResult(stdout, nonce) {
  if (typeof stdout !== 'string') {
    return {
      markerFound: false,
      actualOutput: null,
      stdout: '',
      error: 'Stdout is empty or not a string',
    };
  }

  const markerPrefix = `@@KUNAI:${nonce}@@`;
  const markerIdx = stdout.indexOf(markerPrefix);

  if (markerIdx === -1) {
    return {
      markerFound: false,
      actualOutput: null,
      stdout: stdout.trim(),
      error: 'No result marker found (program may have crashed or exited prematurely)',
    };
  }

  const beforeMarker = stdout.substring(0, markerIdx);
  const afterMarker = stdout.substring(markerIdx + markerPrefix.length);

  const newlineIdx = afterMarker.indexOf('\n');
  const jsonStr = newlineIdx === -1 ? afterMarker.trim() : afterMarker.substring(0, newlineIdx).trim();
  const restOfStdout = newlineIdx === -1 ? '' : afterMarker.substring(newlineIdx + 1);
  const cleanUserStdout = (beforeMarker + (restOfStdout ? '\n' + restOfStdout : '')).trim();

  try {
    const actualOutput = jsonStr === '' || jsonStr === 'null' ? null : JSON.parse(jsonStr);
    return {
      markerFound: true,
      actualOutput,
      stdout: cleanUserStdout,
    };
  } catch (err) {
    return {
      markerFound: false,
      actualOutput: null,
      stdout: cleanUserStdout,
      error: `Failed to parse result JSON: ${err.message}`,
    };
  }
}

export function isDeepEqual(a, b) {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== typeof b) return false;
  if (typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;

  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!isDeepEqual(a[i], b[i])) return false;
    }
    return true;
  }

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;

  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (!isDeepEqual(a[key], b[key])) return false;
  }
  return true;
}

/**
 * Recursively canonicalizes arrays by sorting nested elements so unordered
 * comparisons (1D or nested 2D) match regardless of element order.
 */
export function canonicalizeUnordered(val) {
  if (Array.isArray(val)) {
    return val
      .map(canonicalizeUnordered)
      .sort((a, b) => {
        const sa = JSON.stringify(a);
        const sb = JSON.stringify(b);
        return sa < sb ? -1 : sa > sb ? 1 : 0;
      });
  }
  if (val && typeof val === 'object') {
    const out = {};
    for (const k of Object.keys(val).sort()) {
      out[k] = canonicalizeUnordered(val[k]);
    }
    return out;
  }
  return val;
}

export function isFloatEqual(a, b, epsilon = 1e-5) {
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return true;
    if (a === b) return true;
    const diff = Math.abs(a - b);
    const scale = Math.max(1, Math.abs(a), Math.abs(b));
    return diff <= epsilon * scale;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!isFloatEqual(a[i], b[i], epsilon)) return false;
    }
    return true;
  }
  return isDeepEqual(a, b);
}

export function runCustomChecker(checkerCode, input, expected, actual) {
  if (!checkerCode || typeof checkerCode !== 'string') return false;
  try {
    const sandbox = {
      input: structuredClone(input),
      expected: structuredClone(expected),
      actual: structuredClone(actual),
    };
    const wrapped = `(${checkerCode})(input, expected, actual)`;
    return Boolean(vm.runInNewContext(wrapped, sandbox, { timeout: 100 }));
  } catch {
    return false;
  }
}

export function compareFunctionOutput(actual, expected, compareConfig = {}, input = null) {
  const mode = compareConfig?.mode || 'exact';
  const epsilon = typeof compareConfig?.epsilon === 'number' ? compareConfig.epsilon : 1e-5;

  let matches = false;
  if (mode === 'checker') {
    matches = runCustomChecker(compareConfig?.checkerCode, input, expected, actual);
  } else if (mode === 'unordered') {
    matches = isDeepEqual(canonicalizeUnordered(actual), canonicalizeUnordered(expected));
  } else if (mode === 'float') {
    matches = isFloatEqual(actual, expected, epsilon);
  } else {
    matches = isDeepEqual(actual, expected);
  }

  return { mode, matches, actual, expected };
}
