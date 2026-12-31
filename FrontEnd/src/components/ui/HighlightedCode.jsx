import { Fragment, useMemo } from "react";

const KEYWORDS = new Set([
  "as", "async", "auto", "await", "bool", "boolean", "break", "case", "catch",
  "char", "class", "const", "continue", "def", "default", "delete", "do",
  "double", "elif", "else", "enum", "export", "extends", "false", "False",
  "final", "finally", "float", "for", "from", "function", "if", "implements",
  "import", "in", "include", "inline", "int", "interface", "is", "lambda", "let",
  "long", "namespace", "new", "nil", "None", "not", "null", "nullptr", "or",
  "override", "package", "pass", "private", "protected", "public", "raise",
  "return", "self", "short", "signed", "sizeof", "static", "struct", "super",
  "switch", "template", "this", "throw", "throws", "true", "True", "try",
  "typedef", "typename", "unsigned", "using", "var", "virtual", "void",
  "while", "with", "yield", "and",
]);

const TYPES_AND_BUILTINS = new Set([
  "Array", "ArrayList", "Boolean", "Character", "Collections", "Dict", "Double",
  "HashMap", "HashSet", "Integer", "List", "ListNode", "Long", "Map", "Math",
  "Number", "Object", "Pair", "PriorityQueue", "Queue", "Set", "Solution",
  "Stack", "String", "StringBuilder", "TreeNode", "Tuple", "cout", "cin",
  "endl", "enumerate", "len", "max", "min", "print", "println", "range",
  "size_t", "sort", "std", "string", "unordered_map", "unordered_set", "vector",
]);

const TOKEN_RE =
  /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b(?=\s*\()|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

function tokenizeLine(line) {
  const parts = [];
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;
  let match;

  while ((match = TOKEN_RE.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: line.slice(lastIndex, match.index), cls: "" });
    }
    const token = match[0];
    let cls = "";

    if (token.startsWith("//") || token.startsWith("/*") || (token.startsWith("#") && !token.startsWith("#include"))) {
      cls = "text-slate-400 dark:text-zinc-500 italic";
    } else if (token.startsWith("#include")) {
      cls = "text-violet-600 dark:text-violet-400";
    } else if (token.startsWith('"') || token.startsWith("'") || token.startsWith("`")) {
      cls = "text-emerald-700 dark:text-emerald-400";
    } else if (/^\d/.test(token)) {
      cls = "text-orange-600 dark:text-orange-300";
    } else if (KEYWORDS.has(token)) {
      cls = "text-violet-600 dark:text-violet-400 font-medium";
    } else if (TYPES_AND_BUILTINS.has(token)) {
      cls = "text-amber-600 dark:text-amber-300";
    } else {
      const nextChar = line[TOKEN_RE.lastIndex];
      if (nextChar === "(") {
        cls = "text-sky-600 dark:text-sky-400";
      }
    }

    parts.push({ text: token, cls });
    lastIndex = TOKEN_RE.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push({ text: line.slice(lastIndex), cls: "" });
  }
  return parts;
}

export function HighlightedCode({ code = "", showLineNumbers = true, className = "" }) {
  const lines = useMemo(() => String(code || "").split("\n"), [code]);

  return (
    <pre
      className={`flex font-mono text-[13px] leading-6 text-slate-800 dark:text-zinc-200 ${className}`}
    >
      {showLineNumbers && (
        <div
          aria-hidden="true"
          className="select-none pr-5 text-slate-400 dark:text-zinc-600 text-right shrink-0 tabular-nums"
        >
          {lines.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
      )}
      <code className="whitespace-pre flex-1 min-w-0">
        {lines.map((line, i) => (
          <Fragment key={i}>
            {line.length === 0
              ? "\n"
              : tokenizeLine(line).map((tok, j) =>
                  tok.cls ? (
                    <span key={j} className={tok.cls}>
                      {tok.text}
                    </span>
                  ) : (
                    tok.text
                  )
                )}
            {i < lines.length - 1 && line.length > 0 ? "\n" : null}
          </Fragment>
        ))}
      </code>
    </pre>
  );
}
