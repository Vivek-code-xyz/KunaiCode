export function cleanInput(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

export function normalize(str) {
  if (typeof str !== 'string') return '';
  return cleanInput(str)
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

export function compareOutput(actual, expected) {
  const normalizedActual = normalize(actual);
  const normalizedExpected = normalize(expected);
  return {
    matches: normalizedActual === normalizedExpected,
    normalizedActual,
    normalizedExpected,
  };
}
