import { resolveType } from './types.js';

const KUNAI_JSON_RUNTIME = `
struct ListNode {
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};

struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};

namespace kunai_json {
inline void skip_ws(const string& s, size_t& i) {
    while (i < s.size() && (s[i] == ' ' || s[i] == '\\n' || s[i] == '\\r' || s[i] == '\\t')) i++;
}
inline string parse_str(const string& s, size_t& i) {
    skip_ws(s, i);
    if (i < s.size() && s[i] == '"') i++;
    string res;
    while (i < s.size() && s[i] != '"') {
        if (s[i] == '\\\\' && i + 1 < s.size()) {
            i++;
            if (s[i] == 'n') res += '\\n';
            else if (s[i] == 't') res += '\\t';
            else if (s[i] == 'r') res += '\\r';
            else res += s[i];
        } else {
            res += s[i];
        }
        i++;
    }
    if (i < s.size() && s[i] == '"') i++;
    return res;
}
inline string read_raw_val(const string& s, size_t& i) {
    skip_ws(s, i);
    size_t start = i;
    if (i >= s.size()) return "";
    if (s[i] == '"') {
        i++;
        while (i < s.size() && s[i] != '"') {
            if (s[i] == '\\\\') i++;
            i++;
        }
        if (i < s.size()) i++;
        return s.substr(start, i - start);
    }
    if (s[i] == '[' || s[i] == '{') {
        char open = s[i], close = (open == '[') ? ']' : '}';
        int depth = 0; bool in_str = false;
        while (i < s.size()) {
            if (s[i] == '"' && (i == 0 || s[i-1] != '\\\\')) in_str = !in_str;
            else if (!in_str) {
                if (s[i] == open) depth++;
                else if (s[i] == close && --depth == 0) { i++; break; }
            }
            i++;
        }
        return s.substr(start, i - start);
    }
    while (i < s.size() && s[i] != ',' && s[i] != '}' && s[i] != ']' && !isspace((unsigned char)s[i])) i++;
    return s.substr(start, i - start);
}
inline unordered_map<string, string> parse_obj(const string& s) {
    unordered_map<string, string> m;
    size_t i = 0; skip_ws(s, i);
    if (i < s.size() && s[i] == '{') i++;
    while (i < s.size()) {
        skip_ws(s, i);
        if (i < s.size() && s[i] == '}') break;
        string k = parse_str(s, i);
        skip_ws(s, i);
        if (i < s.size() && s[i] == ':') i++;
        m[k] = read_raw_val(s, i);
        skip_ws(s, i);
        if (i < s.size() && s[i] == ',') i++;
    }
    return m;
}
template<typename T> T from_json(const string& raw);
template<> inline int from_json<int>(const string& raw) { return stoi(raw); }
template<> inline long long from_json<long long>(const string& raw) { return stoll(raw); }
template<> inline double from_json<double>(const string& raw) { return stod(raw); }
template<> inline bool from_json<bool>(const string& raw) { return raw == "true" || raw == "1"; }
template<> inline string from_json<string>(const string& raw) { size_t i = 0; return parse_str(raw, i); }
template<> inline char from_json<char>(const string& raw) { size_t i = 0; string s = parse_str(raw, i); return s.empty() ? '\\0' : s[0]; }
template<typename T> inline vector<T> from_json_vec(const string& raw) {
    vector<T> res; size_t i = 0; skip_ws(raw, i);
    if (i < raw.size() && raw[i] == '[') i++;
    while (i < raw.size()) {
        skip_ws(raw, i);
        if (i < raw.size() && raw[i] == ']') break;
        string elem = read_raw_val(raw, i);
        if (!elem.empty()) res.push_back(from_json<T>(elem));
        skip_ws(raw, i);
        if (i < raw.size() && raw[i] == ',') i++;
    }
    return res;
}
template<> inline vector<int> from_json<vector<int>>(const string& r) { return from_json_vec<int>(r); }
template<> inline vector<long long> from_json<vector<long long>>(const string& r) { return from_json_vec<long long>(r); }
template<> inline vector<double> from_json<vector<double>>(const string& r) { return from_json_vec<double>(r); }
template<> inline vector<bool> from_json<vector<bool>>(const string& r) { return from_json_vec<bool>(r); }
template<> inline vector<string> from_json<vector<string>>(const string& r) { return from_json_vec<string>(r); }
template<> inline vector<vector<int>> from_json<vector<vector<int>>>(const string& r) { return from_json_vec<vector<int>>(r); }
template<> inline vector<vector<string>> from_json<vector<vector<string>>>(const string& r) { return from_json_vec<vector<string>>(r); }

template<> inline ListNode* from_json<ListNode*>(const string& raw) {
    vector<int> vals = from_json<vector<int>>(raw);
    ListNode dummy(0);
    ListNode* cur = &dummy;
    for (int v : vals) { cur->next = new ListNode(v); cur = cur->next; }
    return dummy.next;
}

template<> inline TreeNode* from_json<TreeNode*>(const string& raw) {
    vector<string> tokens;
    size_t i = 0; skip_ws(raw, i);
    if (i < raw.size() && raw[i] == '[') i++;
    while (i < raw.size()) {
        skip_ws(raw, i);
        if (i < raw.size() && raw[i] == ']') break;
        string elem = read_raw_val(raw, i);
        if (!elem.empty()) tokens.push_back(elem);
        skip_ws(raw, i);
        if (i < raw.size() && raw[i] == ',') i++;
    }
    if (tokens.empty() || tokens[0] == "null") return nullptr;
    TreeNode* root = new TreeNode(stoi(tokens[0]));
    queue<TreeNode*> q;
    q.push(root);
    size_t idx = 1;
    while (!q.empty() && idx < tokens.size()) {
        TreeNode* node = q.front(); q.pop();
        if (idx < tokens.size() && tokens[idx] != "null") {
            node->left = new TreeNode(stoi(tokens[idx]));
            q.push(node->left);
        }
        idx++;
        if (idx < tokens.size() && tokens[idx] != "null") {
            node->right = new TreeNode(stoi(tokens[idx]));
            q.push(node->right);
        }
        idx++;
    }
    return root;
}

inline string to_json(int v) { return to_string(v); }
inline string to_json(long long v) { return to_string(v); }
inline string to_json(double v) { ostringstream os; os << v; return os.str(); }
inline string to_json(bool v) { return v ? "true" : "false"; }
inline string to_json(char v) { return string("\\"") + v + "\\""; }
inline string to_json(const string& v) {
    string o = "\\"";
    for (char c : v) {
        if (c == '"') o += "\\\\\\"";
        else if (c == '\\\\') o += "\\\\\\\\";
        else if (c == '\\n') o += "\\\\n";
        else o += c;
    }
    return o + "\\"";
}
template<typename T> inline string to_json(const vector<T>& vec) {
    string o = "[";
    for (size_t i = 0; i < vec.size(); i++) {
        if (i > 0) o += ",";
        o += to_json(vec[i]);
    }
    return o + "]";
}
inline string to_json(ListNode* head) {
    string o = "[";
    unordered_set<ListNode*> seen;
    bool first = true;
    while (head) {
        if (seen.count(head)) throw runtime_error("Cycle detected in ListNode");
        seen.insert(head);
        if (!first) o += ",";
        o += to_string(head->val);
        first = false;
        head = head->next;
    }
    return o + "]";
}
inline string to_json(TreeNode* root) {
    if (!root) return "[]";
    vector<string> vals;
    queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        TreeNode* n = q.front(); q.pop();
        if (!n) vals.push_back("null");
        else {
            vals.push_back(to_string(n->val));
            q.push(n->left);
            q.push(n->right);
        }
    }
    while (!vals.empty() && vals.back() == "null") vals.pop_back();
    string o = "[";
    for (size_t i = 0; i < vals.size(); i++) {
        if (i > 0) o += ",";
        o += vals[i];
    }
    return o + "]";
}
}
`;

export const CppGenerator = {
  language: 'cpp',

  validateCode(userCode) {
    if (/\bint\s+main\s*\(|\bvoid\s+main\s*\(|\bmain\s*\(/.test(userCode)) {
      return {
        valid: false,
        error: "Defining 'main' function is not allowed in Solution code.",
      };
    }
    return { valid: true };
  },

  genStub(spec) {
    const { className = 'Solution', functionName, params = [], returns = 'void' } = spec.signature;
    const returnType = resolveType(returns, 'cpp');
    const paramList = params
      .map((p) => {
        const typeStr = resolveType(p.type, 'cpp');
        if (typeStr.startsWith('vector<') || typeStr === 'string') {
          return `${typeStr}& ${p.name}`;
        }
        return `${typeStr} ${p.name}`;
      })
      .join(', ');

    return [
      `class ${className} {`,
      `public:`,
      `    ${returnType} ${functionName}(${paramList}) {`,
      `        `,
      `    }`,
      `};`,
    ].join('\n');
  },

  genPrelude() {
    return [
      `#include <iostream>`,
      `#include <sstream>`,
      `#include <vector>`,
      `#include <string>`,
      `#include <queue>`,
      `#include <unordered_map>`,
      `#include <unordered_set>`,
      `#include <map>`,
      `#include <set>`,
      `#include <algorithm>`,
      `#include <numeric>`,
      `#include <cmath>`,
      `#include <cctype>`,
      `using namespace std;`,
      KUNAI_JSON_RUNTIME,
      ``,
    ].join('\n');
  },

  genDriver(spec, nonce) {
    const { className = 'Solution', functionName, params = [], returns = 'void', mutates } = spec.signature;

    const deserializations = params
      .map((p) => {
        const cppType = resolveType(p.type, 'cpp');
        return `        ${cppType} arg_${p.name} = kunai_json::from_json<${cppType}>(data["${p.name}"]);`;
      })
      .join('\n');

    const callArgs = params.map((p) => `arg_${p.name}`).join(', ');

    let callAndSerialize = '';
    if (returns === 'void' && mutates) {
      callAndSerialize = `        sol.${functionName}(${callArgs});\n        string out_json = kunai_json::to_json(arg_${mutates});`;
    } else if (returns === 'void') {
      callAndSerialize = `        sol.${functionName}(${callArgs});\n        string out_json = "null";`;
    } else {
      callAndSerialize = `        auto result = sol.${functionName}(${callArgs});\n        string out_json = kunai_json::to_json(result);`;
    }

    return [
      ``,
      `int main() {`,
      `    ios_base::sync_with_stdio(false);`,
      `    cin.tie(NULL);`,
      `    try {`,
      `        string input_str((istreambuf_iterator<char>(cin)), istreambuf_iterator<char>());`,
      `        if (input_str.empty()) return 0;`,
      `        auto data = kunai_json::parse_obj(input_str);`,
      deserializations,
      `        ${className} sol;`,
      callAndSerialize,
      `        cout << "\\n@@KUNAI:${nonce}@@" << out_json << "\\n";`,
      `        return 0;`,
      `    } catch (const exception& e) {`,
      `        cerr << "Runtime Exception in Driver: " << e.what() << "\\n";`,
      `        return 1;`,
      `    }`,
      `}`,
      ``,
    ].join('\n');
  },

  buildSource(spec, userCode, nonce) {
    const prelude = this.genPrelude(spec);
    const driver = this.genDriver(spec, nonce);
    const lineDirective = `#line 1 "Solution.cpp"\n`;
    return `${prelude}${lineDirective}${userCode}\n${driver}`;
  },

  remapCompileErrors(errorStr) {
    if (!errorStr) return '';
    return errorStr
      .replace(/Solution\.cpp:(\d+):/g, 'Line $1:')
      .replace(/main\.cpp:(\d+):/g, 'Line $1:');
  },
};
