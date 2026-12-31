import { CppGenerator } from './judge/cpp.js';
import { PythonGenerator } from './judge/python.js';
import { JavaGenerator } from './judge/java.js';
import { JavaScriptGenerator } from './judge/javascript.js';

export function generateStartCodeForProblem(signature) {
  if (!signature || !signature.functionName) {
    return [];
  }

  const spec = { signature };

  return [
    { language: 'python', initialCode: PythonGenerator.genStub(spec) },
    { language: 'cpp', initialCode: CppGenerator.genStub(spec) },
    { language: 'java', initialCode: JavaGenerator.genStub(spec) },
    { language: 'javascript', initialCode: JavaScriptGenerator.genStub(spec) },
  ];
}
