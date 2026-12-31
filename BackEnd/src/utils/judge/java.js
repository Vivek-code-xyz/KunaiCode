import { resolveType } from './types.js';

/**
 * Self-contained Java generator for single-file compilation (OnlineCompiler.io).
 * Hoists user imports to the top of the file, strips `public` from `public class Solution`
 * so `public class Main` remains the entry class, and provides ListNode/TreeNode + KunaiJson.
 */

const JAVA_RUNTIME = `
class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}

class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) {
        this.val = val;
        this.left = left;
        this.right = right;
    }
}

class KunaiJson {
    private static int skipWs(String s, int i) {
        while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++;
        return i;
    }

    private static String parseString(String s, int[] idx) {
        int i = skipWs(s, idx[0]);
        if (i < s.length() && s.charAt(i) == '"') i++;
        StringBuilder sb = new StringBuilder();
        while (i < s.length() && s.charAt(i) != '"') {
            if (s.charAt(i) == '\\\\' && i + 1 < s.length()) {
                i++;
                char c = s.charAt(i);
                if (c == 'n') sb.append('\\n');
                else if (c == 't') sb.append('\\t');
                else if (c == 'r') sb.append('\\r');
                else sb.append(c);
            } else {
                sb.append(s.charAt(i));
            }
            i++;
        }
        if (i < s.length() && s.charAt(i) == '"') i++;
        idx[0] = i;
        return sb.toString();
    }

    private static String readRaw(String s, int[] idx) {
        int i = skipWs(s, idx[0]);
        int start = i;
        if (i >= s.length()) return "";
        char ch = s.charAt(i);
        if (ch == '"') {
            i++;
            while (i < s.length() && s.charAt(i) != '"') {
                if (s.charAt(i) == '\\\\') i++;
                i++;
            }
            if (i < s.length()) i++;
            idx[0] = i;
            return s.substring(start, i);
        }
        if (ch == '[' || ch == '{') {
            char open = ch, close = (open == '[') ? ']' : '}';
            int depth = 0;
            boolean inStr = false;
            while (i < s.length()) {
                char c = s.charAt(i);
                if (c == '"' && (i == 0 || s.charAt(i - 1) != '\\\\')) inStr = !inStr;
                else if (!inStr) {
                    if (c == open) depth++;
                    else if (c == close && --depth == 0) { i++; break; }
                }
                i++;
            }
            idx[0] = i;
            return s.substring(start, i);
        }
        while (i < s.length() && s.charAt(i) != ',' && s.charAt(i) != '}' && s.charAt(i) != ']' && !Character.isWhitespace(s.charAt(i))) i++;
        idx[0] = i;
        return s.substring(start, i);
    }

    public static Map<String, String> parseObject(String s) {
        Map<String, String> map = new HashMap<>();
        int[] idx = new int[]{ skipWs(s, 0) };
        if (idx[0] < s.length() && s.charAt(idx[0]) == '{') idx[0]++;
        while (idx[0] < s.length()) {
            idx[0] = skipWs(s, idx[0]);
            if (idx[0] < s.length() && s.charAt(idx[0]) == '}') break;
            String key = parseString(s, idx);
            idx[0] = skipWs(s, idx[0]);
            if (idx[0] < s.length() && s.charAt(idx[0]) == ':') idx[0]++;
            map.put(key, readRaw(s, idx));
            idx[0] = skipWs(s, idx[0]);
            if (idx[0] < s.length() && s.charAt(idx[0]) == ',') idx[0]++;
        }
        return map;
    }

    public static List<String> parseArrayRaw(String raw) {
        List<String> list = new ArrayList<>();
        int[] idx = new int[]{ skipWs(raw, 0) };
        if (idx[0] < raw.length() && raw.charAt(idx[0]) == '[') idx[0]++;
        while (idx[0] < raw.length()) {
            idx[0] = skipWs(raw, idx[0]);
            if (idx[0] < raw.length() && raw.charAt(idx[0]) == ']') break;
            String el = readRaw(raw, idx);
            if (!el.isEmpty()) list.add(el);
            idx[0] = skipWs(raw, idx[0]);
            if (idx[0] < raw.length() && raw.charAt(idx[0]) == ',') idx[0]++;
        }
        return list;
    }

    public static int toInt(String r) { return Integer.parseInt(r.trim()); }
    public static long toLong(String r) { return Long.parseLong(r.trim()); }
    public static double toDouble(String r) { return Double.parseDouble(r.trim()); }
    public static boolean toBool(String r) { return "true".equals(r.trim()) || "1".equals(r.trim()); }
    public static String toStr(String r) { return parseString(r, new int[]{0}); }
    public static char toChar(String r) { String s = toStr(r); return s.isEmpty() ? '\\0' : s.charAt(0); }

    public static int[] toIntArray(String r) {
        List<String> items = parseArrayRaw(r);
        int[] arr = new int[items.size()];
        for (int i = 0; i < items.size(); i++) arr[i] = toInt(items.get(i));
        return arr;
    }
    public static long[] toLongArray(String r) {
        List<String> items = parseArrayRaw(r);
        long[] arr = new long[items.size()];
        for (int i = 0; i < items.size(); i++) arr[i] = toLong(items.get(i));
        return arr;
    }
    public static double[] toDoubleArray(String r) {
        List<String> items = parseArrayRaw(r);
        double[] arr = new double[items.size()];
        for (int i = 0; i < items.size(); i++) arr[i] = toDouble(items.get(i));
        return arr;
    }
    public static boolean[] toBoolArray(String r) {
        List<String> items = parseArrayRaw(r);
        boolean[] arr = new boolean[items.size()];
        for (int i = 0; i < items.size(); i++) arr[i] = toBool(items.get(i));
        return arr;
    }
    public static String[] toStringArray(String r) {
        List<String> items = parseArrayRaw(r);
        String[] arr = new String[items.size()];
        for (int i = 0; i < items.size(); i++) arr[i] = toStr(items.get(i));
        return arr;
    }
    public static int[][] toInt2DArray(String r) {
        List<String> items = parseArrayRaw(r);
        int[][] arr = new int[items.size()][];
        for (int i = 0; i < items.size(); i++) arr[i] = toIntArray(items.get(i));
        return arr;
    }
    public static String[][] toString2DArray(String r) {
        List<String> items = parseArrayRaw(r);
        String[][] arr = new String[items.size()][];
        for (int i = 0; i < items.size(); i++) arr[i] = toStringArray(items.get(i));
        return arr;
    }
    public static ListNode toListNode(String r) {
        int[] vals = toIntArray(r);
        ListNode dummy = new ListNode(0), cur = dummy;
        for (int v : vals) { cur.next = new ListNode(v); cur = cur.next; }
        return dummy.next;
    }
    public static TreeNode toTreeNode(String r) {
        List<String> tokens = parseArrayRaw(r);
        if (tokens.isEmpty() || "null".equals(tokens.get(0))) return null;
        TreeNode root = new TreeNode(toInt(tokens.get(0)));
        Queue<TreeNode> q = new LinkedList<>();
        q.add(root);
        int i = 1;
        while (!q.isEmpty() && i < tokens.size()) {
            TreeNode n = q.poll();
            if (i < tokens.size() && !"null".equals(tokens.get(i))) {
                n.left = new TreeNode(toInt(tokens.get(i)));
                q.add(n.left);
            }
            i++;
            if (i < tokens.size() && !"null".equals(tokens.get(i))) {
                n.right = new TreeNode(toInt(tokens.get(i)));
                q.add(n.right);
            }
            i++;
        }
        return root;
    }

    public static String stringify(int v) { return String.valueOf(v); }
    public static String stringify(long v) { return String.valueOf(v); }
    public static String stringify(double v) { return String.valueOf(v); }
    public static String stringify(boolean v) { return String.valueOf(v); }
    public static String stringify(char v) { return stringify(String.valueOf(v)); }
    public static String stringify(String v) {
        if (v == null) return "null";
        return "\\"" + v.replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"").replace("\\n", "\\\\n") + "\\"";
    }
    public static String stringify(int[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if (i > 0) sb.append(","); sb.append(arr[i]); }
        return sb.append("]").toString();
    }
    public static String stringify(long[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if (i > 0) sb.append(","); sb.append(arr[i]); }
        return sb.append("]").toString();
    }
    public static String stringify(double[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if (i > 0) sb.append(","); sb.append(arr[i]); }
        return sb.append("]").toString();
    }
    public static String stringify(boolean[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if (i > 0) sb.append(","); sb.append(arr[i]); }
        return sb.append("]").toString();
    }
    public static String stringify(String[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if (i > 0) sb.append(","); sb.append(stringify(arr[i])); }
        return sb.append("]").toString();
    }
    public static String stringify(int[][] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if (i > 0) sb.append(","); sb.append(stringify(arr[i])); }
        return sb.append("]").toString();
    }
    public static String stringify(String[][] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if (i > 0) sb.append(","); sb.append(stringify(arr[i])); }
        return sb.append("]").toString();
    }
    public static String stringify(ListNode head) {
        StringBuilder sb = new StringBuilder("[");
        Set<ListNode> seen = new HashSet<>();
        boolean first = true;
        while (head != null) {
            if (!seen.add(head)) throw new RuntimeException("Cycle detected in ListNode");
            if (!first) sb.append(",");
            sb.append(head.val);
            first = false;
            head = head.next;
        }
        return sb.append("]").toString();
    }
    public static String stringify(TreeNode root) {
        if (root == null) return "[]";
        List<String> vals = new ArrayList<>();
        Queue<TreeNode> q = new LinkedList<>();
        q.add(root);
        while (!q.isEmpty()) {
            TreeNode n = q.poll();
            if (n == null) vals.add("null");
            else { vals.add(String.valueOf(n.val)); q.add(n.left); q.add(n.right); }
        }
        while (!vals.isEmpty() && "null".equals(vals.get(vals.size() - 1))) vals.remove(vals.size() - 1);
        return "[" + String.join(",", vals) + "]";
    }
}
`;

function deserializeExpr(typeStr, rawExpr) {
  switch (typeStr) {
    case 'int': return `KunaiJson.toInt(${rawExpr})`;
    case 'long': return `KunaiJson.toLong(${rawExpr})`;
    case 'double': return `KunaiJson.toDouble(${rawExpr})`;
    case 'bool': return `KunaiJson.toBool(${rawExpr})`;
    case 'string': return `KunaiJson.toStr(${rawExpr})`;
    case 'char': return `KunaiJson.toChar(${rawExpr})`;
    case 'int[]': return `KunaiJson.toIntArray(${rawExpr})`;
    case 'long[]': return `KunaiJson.toLongArray(${rawExpr})`;
    case 'double[]': return `KunaiJson.toDoubleArray(${rawExpr})`;
    case 'bool[]': return `KunaiJson.toBoolArray(${rawExpr})`;
    case 'string[]': return `KunaiJson.toStringArray(${rawExpr})`;
    case 'int[][]': return `KunaiJson.toInt2DArray(${rawExpr})`;
    case 'string[][]': return `KunaiJson.toString2DArray(${rawExpr})`;
    case 'ListNode': return `KunaiJson.toListNode(${rawExpr})`;
    case 'TreeNode': return `KunaiJson.toTreeNode(${rawExpr})`;
    default: throw new Error(`Unsupported Java parameter type: ${typeStr}`);
  }
}

export const JavaGenerator = {
  language: 'java',

  validateCode(userCode) {
    if (/public\s+static\s+void\s+main\s*\(/.test(userCode)) {
      return {
        valid: false,
        error: "Defining 'main' method is not allowed in Solution code.",
      };
    }
    return { valid: true };
  },

  genStub(spec) {
    const { className = 'Solution', functionName, params = [], returns = 'void' } = spec.signature;
    const returnType = resolveType(returns, 'java');
    const paramList = params
      .map((p) => `${resolveType(p.type, 'java')} ${p.name}`)
      .join(', ');

    return [
      `class ${className} {`,
      `    public ${returnType} ${functionName}(${paramList}) {`,
      `        `,
      `    }`,
      `}`,
    ].join('\n');
  },

  genPrelude(userImports = []) {
    const baseImports = [
      `import java.io.*;`,
      `import java.util.*;`,
      ...userImports,
    ];
    return [...new Set(baseImports)].join('\n') + '\n' + JAVA_RUNTIME + '\n';
  },

  genDriver(spec, nonce) {
    const { className = 'Solution', functionName, params = [], returns = 'void', mutates } = spec.signature;

    const deserializations = params
      .map((p) => {
        const jType = resolveType(p.type, 'java');
        const expr = deserializeExpr(p.type, `data.get("${p.name}")`);
        return `            ${jType} arg_${p.name} = ${expr};`;
      })
      .join('\n');

    const callArgs = params.map((p) => `arg_${p.name}`).join(', ');

    let callAndSerialize = '';
    if (returns === 'void' && mutates) {
      callAndSerialize = `            sol.${functionName}(${callArgs});\n            String outJson = KunaiJson.stringify(arg_${mutates});`;
    } else if (returns === 'void') {
      callAndSerialize = `            sol.${functionName}(${callArgs});\n            String outJson = "null";`;
    } else {
      const retType = resolveType(returns, 'java');
      callAndSerialize = `            ${retType} res = sol.${functionName}(${callArgs});\n            String outJson = KunaiJson.stringify(res);`;
    }

    return [
      ``,
      `public class Main {`,
      `    public static void main(String[] args) {`,
      `        try {`,
      `            BufferedReader br = new BufferedReader(new InputStreamReader(System.in));`,
      `            StringBuilder sb = new StringBuilder();`,
      `            String line;`,
      `            while ((line = br.readLine()) != null) sb.append(line).append("\\n");`,
      `            String raw = sb.toString().trim();`,
      `            if (raw.isEmpty()) return;`,
      `            Map<String, String> data = KunaiJson.parseObject(raw);`,
      deserializations,
      `            ${className} sol = new ${className}();`,
      callAndSerialize,
      `            System.out.print("\\n@@KUNAI:${nonce}@@" + outJson + "\\n");`,
      `        } catch (Exception e) {`,
      `            System.err.println("Driver Exception: " + e.getMessage());`,
      `            System.exit(1);`,
      `        }`,
      `    }`,
      `}`,
      ``,
    ].join('\n');
  },

  buildSource(spec, userCode, nonce) {
    // Hoist user `import ...;` lines to top and strip `public ` from `public class Solution`
    const lines = userCode.split('\n');
    const userImports = [];
    const codeLines = [];
    for (const l of lines) {
      if (/^\s*import\s+[\w.*]+;\s*$/.test(l)) {
        userImports.push(l.trim());
        codeLines.push(''); // preserve line numbering
      } else {
        codeLines.push(l.replace(/\bpublic\s+class\s+Solution\b/, 'class Solution'));
      }
    }

    const prelude = this.genPrelude(userImports);
    const driver = this.genDriver(spec, nonce);
    return `${prelude}${codeLines.join('\n')}\n${driver}`;
  },

  remapCompileErrors(errorStr) {
    if (!errorStr) return '';
    return errorStr;
  },
};
