import "dotenv/config";
import connectDB from "../src/config/db.js";
import { Problem } from "../src/models/problem.js";
import { User } from "../src/models/user.js";
import { generateStartCodeForProblem } from "../src/utils/stubGenerator.js";
import { judgeBatchSubmission } from "../src/utils/judgeClient.js";

const PROBLEMS = [
  {
    title: "Two Sum",
    difficulty: "easy",
    tags: ["array", "hash-table"],
    kind: "function",
    description: `Given an array of integers \`nums\` and an integer \`target\`, return **indices of the two numbers** such that they add up to \`target\`.

You may assume that each input would have **exactly one solution**, and you may not use the **same** element twice.

You can return the answer in any order.

### Constraints
- \`2 <= nums.length <= 10^4\`
- \`-10^9 <= nums[i] <= 10^9\`
- \`-10^9 <= target <= 10^9\`
- **Only one valid answer exists.**`,
    signature: {
      className: "Solution",
      functionName: "twoSum",
      params: [
        { name: "nums", type: "int[]" },
        { name: "target", type: "int" },
      ],
      returns: "int[]",
      mutates: null,
    },
    compare: { mode: "exact" },
    visibleTestCases: [
      {
        input: { nums: [2, 7, 11, 15], target: 9 },
        output: [0, 1],
        explaination: "Because nums[0] + nums[1] == 9, we return [0, 1].",
      },
      {
        input: { nums: [3, 2, 4], target: 6 },
        output: [1, 2],
        explaination: "Because nums[1] + nums[2] == 6, we return [1, 2].",
      },
      {
        input: { nums: [3, 3], target: 6 },
        output: [0, 1],
        explaination: "Because nums[0] + nums[1] == 6, we return [0, 1].",
      },
    ],
    hiddenTestCases: [
      { input: { nums: [-1, -2, -3, -4, -5], target: -8 }, output: [2, 4] },
      { input: { nums: [0, 4, 3, 0], target: 0 }, output: [0, 3] },
      { input: { nums: [1, 5, 9, 13, 19], target: 20 }, output: [0, 4] },
      { input: { nums: [-10, 7, 19, 15], target: 9 }, output: [0, 2] },
    ],
    referenceCode: [
      {
        language: "python",
        completeCode: `class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for i, x in enumerate(nums):
            need = target - x
            if need in seen:
                return [seen[need], i]
            seen[x] = i
        return []`,
      },
      {
        language: "javascript",
        completeCode: `class Solution {
  twoSum(nums, target) {
    const seen = new Map();
    for (let i = 0; i < nums.length; i++) {
      const need = target - nums[i];
      if (seen.has(need)) return [seen.get(need), i];
      seen.set(nums[i], i);
    }
    return [];
  }
}`,
      },
    ],
  },
  {
    title: "Valid Parentheses",
    difficulty: "easy",
    tags: ["string", "stack"],
    kind: "function",
    description: `Given a string \`s\` containing just the characters \`'('\`, \`')'\`, \`'{'\`, \`'}'\`, \`'['\` and \`']'\`, determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.

### Constraints
- \`1 <= s.length <= 10^4\`
- \`s\` consists of parentheses only \`'()[]{}'\`.`,
    signature: {
      className: "Solution",
      functionName: "isValid",
      params: [{ name: "s", type: "string" }],
      returns: "bool",
      mutates: null,
    },
    compare: { mode: "exact" },
    visibleTestCases: [
      {
        input: { s: "()" },
        output: true,
        explaination: "The single pair of parentheses is properly opened and closed.",
      },
      {
        input: { s: "()[]{}" },
        output: true,
        explaination: "Each bracket type is opened and closed in valid sequence.",
      },
      {
        input: { s: "(]" },
        output: false,
        explaination: "An opening '(' cannot be closed by ']'.",
      },
    ],
    hiddenTestCases: [
      { input: { s: "([])" }, output: true },
      { input: { s: "([)]" }, output: false },
      { input: { s: "(" }, output: false },
      { input: { s: "((({{{[[[]]]}}})))" }, output: true },
      { input: { s: "]]" }, output: false },
    ],
    referenceCode: [
      {
        language: "python",
        completeCode: `class Solution:
    def isValid(self, s: str) -> bool:
        pairs = {')': '(', ']': '[', '}': '{'}
        stack = []
        for ch in s:
            if ch in pairs:
                if not stack or stack[-1] != pairs[ch]:
                    return False
                stack.pop()
            else:
                stack.append(ch)
        return len(stack) == 0`,
      },
      {
        language: "javascript",
        completeCode: `class Solution {
  isValid(s) {
    const pairs = { ')': '(', ']': '[', '}': '{' };
    const stack = [];
    for (const ch of s) {
      if (pairs[ch]) {
        if (stack.pop() !== pairs[ch]) return false;
      } else {
        stack.push(ch);
      }
    }
    return stack.length === 0;
  }
}`,
      },
    ],
  },
  {
    title: "Product of Array Except Self",
    difficulty: "medium",
    tags: ["array", "prefix-sum"],
    kind: "function",
    description: `Given an integer array \`nums\`, return an array \`answer\` such that \`answer[i]\` is equal to the product of all the elements of \`nums\` except \`nums[i]\`.

The product of any prefix or suffix of \`nums\` is **guaranteed** to fit in a **32-bit** integer.

You must write an algorithm that runs in \`O(n)\` time and without using the division operation.

### Constraints
- \`2 <= nums.length <= 10^5\`
- \`-30 <= nums[i] <= 30\`
- The product of any prefix or suffix of \`nums\` is guaranteed to fit in a **32-bit** integer.`,
    signature: {
      className: "Solution",
      functionName: "productExceptSelf",
      params: [{ name: "nums", type: "int[]" }],
      returns: "int[]",
      mutates: null,
    },
    compare: { mode: "exact" },
    visibleTestCases: [
      {
        input: { nums: [1, 2, 3, 4] },
        output: [24, 12, 8, 6],
        explaination: "For index 0: 2*3*4 = 24; index 1: 1*3*4 = 12; index 2: 1*2*4 = 8; index 3: 1*2*3 = 6.",
      },
      {
        input: { nums: [-1, 1, 0, -3, 3] },
        output: [0, 0, 9, 0, 0],
        explaination: "All positions except index 2 (where 0 sits) multiply by 0; at index 2, (-1)*1*(-3)*3 = 9.",
      },
      {
        input: { nums: [2, 3] },
        output: [3, 2],
        explaination: "Swapping products of the two elements gives [3, 2].",
      },
    ],
    hiddenTestCases: [
      { input: { nums: [0, 0] }, output: [0, 0] },
      { input: { nums: [-2, -3, -4] }, output: [12, 8, 6] },
      { input: { nums: [5, 1, 2, 3, 4] }, output: [24, 120, 60, 40, 30] },
      { input: { nums: [1, 1, 1, 1] }, output: [1, 1, 1, 1] },
    ],
    referenceCode: [
      {
        language: "python",
        completeCode: `class Solution:
    def productExceptSelf(self, nums: List[int]) -> List[int]:
        n = len(nums)
        ans = [1] * n
        prefix = 1
        for i in range(n):
            ans[i] = prefix
            prefix *= nums[i]
        suffix = 1
        for i in range(n - 1, -1, -1):
            ans[i] *= suffix
            suffix *= nums[i]
        return ans`,
      },
      {
        language: "javascript",
        completeCode: `class Solution {
  productExceptSelf(nums) {
    const n = nums.length;
    const ans = new Array(n).fill(1);
    let prefix = 1;
    for (let i = 0; i < n; i++) {
      ans[i] = prefix;
      prefix *= nums[i];
    }
    let suffix = 1;
    for (let i = n - 1; i >= 0; i--) {
      ans[i] *= suffix;
      suffix *= nums[i];
    }
    return ans;
  }
}`,
      },
    ],
  },
  {
    title: "Longest Substring Without Repeating Characters",
    difficulty: "medium",
    tags: ["string", "sliding-window", "hash-table"],
    kind: "function",
    description: `Given a string \`s\`, find the length of the **longest substring** without repeating characters.

### Constraints
- \`0 <= s.length <= 5 * 10^4\`
- \`s\` consists of English letters, digits, symbols and spaces.`,
    signature: {
      className: "Solution",
      functionName: "lengthOfLongestSubstring",
      params: [{ name: "s", type: "string" }],
      returns: "int",
      mutates: null,
    },
    compare: { mode: "exact" },
    visibleTestCases: [
      {
        input: { s: "abcabcbb" },
        output: 3,
        explaination: 'The answer is "abc", with the length of 3.',
      },
      {
        input: { s: "bbbbb" },
        output: 1,
        explaination: 'The answer is "b", with the length of 1.',
      },
      {
        input: { s: "pwwkew" },
        output: 3,
        explaination: 'The answer is "wke", with the length of 3. Notice "pwke" is a subsequence, not a substring.',
      },
    ],
    hiddenTestCases: [
      { input: { s: "" }, output: 0 },
      { input: { s: " " }, output: 1 },
      { input: { s: "au" }, output: 2 },
      { input: { s: "dvdf" }, output: 3 },
      { input: { s: "tmmzuxt" }, output: 5 },
    ],
    referenceCode: [
      {
        language: "python",
        completeCode: `class Solution:
    def lengthOfLongestSubstring(self, s: str) -> int:
        last = {}
        left = 0
        best = 0
        for right, ch in enumerate(s):
            if ch in last and last[ch] >= left:
                left = last[ch] + 1
            last[ch] = right
            best = max(best, right - left + 1)
        return best`,
      },
      {
        language: "javascript",
        completeCode: `class Solution {
  lengthOfLongestSubstring(s) {
    const last = new Map();
    let left = 0;
    let best = 0;
    for (let right = 0; right < s.length; right++) {
      const ch = s[right];
      if (last.has(ch) && last.get(ch) >= left) {
        left = last.get(ch) + 1;
      }
      last.set(ch, right);
      best = Math.max(best, right - left + 1);
    }
    return best;
  }
}`,
      },
    ],
  },
  {
    title: "Trapping Rain Water",
    difficulty: "hard",
    tags: ["array", "two-pointers", "dynamic-programming"],
    kind: "function",
    description: `Given \`n\` non-negative integers representing an elevation map where the width of each bar is \`1\`, compute how much water it can trap after raining.

### Constraints
- \`n == height.length\`
- \`1 <= n <= 2 * 10^4\`
- \`0 <= height[i] <= 10^5\``,
    signature: {
      className: "Solution",
      functionName: "trap",
      params: [{ name: "height", type: "int[]" }],
      returns: "int",
      mutates: null,
    },
    compare: { mode: "exact" },
    visibleTestCases: [
      {
        input: { height: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1] },
        output: 6,
        explaination: "The elevation map traps 6 units of rain water across the valleys.",
      },
      {
        input: { height: [4, 2, 0, 3, 2, 5] },
        output: 9,
        explaination: "Between walls 4 and 5, 2 + 4 + 1 + 2 = 9 units of water are trapped.",
      },
      {
        input: { height: [2, 0, 2] },
        output: 2,
        explaination: "2 units of water are trapped in the middle valley.",
      },
    ],
    hiddenTestCases: [
      { input: { height: [0] }, output: 0 },
      { input: { height: [1, 2, 3, 4, 5] }, output: 0 },
      { input: { height: [5, 4, 3, 2, 1] }, output: 0 },
      { input: { height: [5, 0, 0, 0, 5] }, output: 15 },
      { input: { height: [3, 1, 2, 1, 4] }, output: 5 },
    ],
    referenceCode: [
      {
        language: "python",
        completeCode: `class Solution:
    def trap(self, height: List[int]) -> int:
        left, right = 0, len(height) - 1
        left_max = right_max = 0
        water = 0
        while left < right:
            if height[left] <= height[right]:
                left_max = max(left_max, height[left])
                water += left_max - height[left]
                left += 1
            else:
                right_max = max(right_max, height[right])
                water += right_max - height[right]
                right -= 1
        return water`,
      },
      {
        language: "javascript",
        completeCode: `class Solution {
  trap(height) {
    let left = 0;
    let right = height.length - 1;
    let leftMax = 0;
    let rightMax = 0;
    let water = 0;
    while (left < right) {
      if (height[left] <= height[right]) {
        leftMax = Math.max(leftMax, height[left]);
        water += leftMax - height[left];
        left++;
      } else {
        rightMax = Math.max(rightMax, height[right]);
        water += rightMax - height[right];
        right--;
      }
    }
    return water;
  }
}`,
      },
    ],
  },
];

async function run() {
  await connectDB();
  const admin = await User.findOne({ role: "admin" }).select("_id emailId");
  if (!admin) throw new Error("No admin user found in database");

  for (const spec of PROBLEMS) {
    const allTests = [...spec.visibleTestCases, ...spec.hiddenTestCases].map((tc) => ({
      input: tc.input,
      expectedOutput: tc.output,
    }));

    for (const ref of spec.referenceCode) {
      let passedTotal = 0;
      for (let i = 0; i < allTests.length; i += 4) {
        const chunk = allTests.slice(i, i + 4);
        let res = null;
        for (let attempt = 1; attempt <= 3; attempt++) {
          res = await judgeBatchSubmission({
            language: ref.language,
            code: ref.completeCode,
            testCases: chunk,
            options: { stopOnFirstFailure: true },
            kind: "function",
            signature: spec.signature,
            compare: spec.compare,
          });
          if (res.status === "System Error" && /rate limit|429/i.test(res.message || "")) {
            await new Promise((r) => setTimeout(r, 5000 * attempt));
            continue;
          }
          break;
        }

        if (res.status !== "Accepted") {
          console.error("Judge response:", JSON.stringify(res, null, 2));
          throw new Error(
            `Judge verification failed for "${spec.title}" (${ref.language}): ${res.status}`
          );
        }
        passedTotal += res.summary?.passed || chunk.length;
        await new Promise((r) => setTimeout(r, 1200));
      }
      console.log(`✔ Verified "${spec.title}" [${ref.language}] — ${passedTotal}/${allTests.length} passed`);
    }

    const startCode = generateStartCodeForProblem(spec.signature);
    await Problem.findOneAndUpdate(
      { title: spec.title },
      { ...spec, startCode, problemCreater: admin._id },
      { upsert: true, new: true, runValidators: true }
    );
    console.log(`✔ Saved "${spec.title}" (${spec.difficulty})`);
  }

  console.log("\nAll 5 problems verified with judge and seeded successfully!");
  process.exit(0);
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
