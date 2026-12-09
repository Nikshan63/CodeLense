/**
 * Curated LeetCode-style Problem Bank with multi-language templates,
 * deep mental-model explanations, complexity budgets, and tiered approaches.
 */

window.SUPPORTED_LANGUAGES = [
  { id: "python", name: "Python", ext: ".py", comment: "#" },
  { id: "javascript", name: "JavaScript", ext: ".js", comment: "//" },
  { id: "typescript", name: "TypeScript", ext: ".ts", comment: "//" },
  { id: "java", name: "Java", ext: ".java", comment: "//" },
  { id: "cpp", name: "C++", ext: ".cpp", comment: "//" },
  { id: "go", name: "Go", ext: ".go", comment: "//" },
  { id: "rust", name: "Rust", ext: ".rs", comment: "//" }
];

window.PROBLEMS = [
  {
    id: "two-sum",
    title: "1. Two Sum",
    difficulty: "Easy",
    category: "Arrays & Hashing",
    tags: ["Hash Map", "Complement Lookup", "Array"],
    constraints: [
      "2 <= nums.length <= 10^4",
      "-10^9 <= nums[i] <= 10^9",
      "-10^9 <= target <= 10^9",
      "Only one valid answer exists."
    ],
    targetComplexity: { time: "O(n)", space: "O(n)", budget: "n <= 10^4 (avoid O(n^2) at scale)" },
    statement: `Given an array of integers <code>nums</code> and an integer <code>target</code>, return indices of the two numbers such that they add up to <code>target</code>.<br><br>You may assume that each input would have <strong>exactly one solution</strong>, and you may not use the same element twice. You can return the answer in any order.`,
    examples: [
      { input: "nums = [2, 7, 11, 15], target = 9", output: "[0, 1]", explanation: "nums[0] + nums[1] == 9, so return [0, 1]." },
      { input: "nums = [3, 2, 4], target = 6", output: "[1, 2]", explanation: "nums[1] + nums[2] == 6." }
    ],
    whatItActuallyAsks: {
      coreQuestion: "For every element x, have we already seen its exact partner (target - x) earlier?",
      mentalModel: "Don't pair every element with every other element. Turn a 'search all pairs' problem into a 'remember what you've seen' problem.",
      whyNaiveFails: "Checking all pairs (i, j) repeats work: for each element, you scan the rest of the array linearly, wasting O(n) time per element.",
      keyInsight: "Subtraction fixes the partner: if a + b = target, then knowing a tells you b = target - a immediately. A Hash Map answers 'have I seen b, and at what index?' in O(1) average time."
    },
    approaches: [
      {
        name: "Brute Force Pair Scan",
        pattern: "nested-loops",
        time: "O(n²)",
        space: "O(1)",
        rating: "suboptimal",
        summary: "Test every pair (i, j) with nested loops.",
        whyImprove: "Repeats linear scans for every number. At n = 10^4 or 10^5, ~50M–5B operations cause Time Limit Exceeded (TLE)."
      },
      {
        name: "Hash Map Complement Lookup (Optimal)",
        pattern: "hash-map",
        time: "O(n)",
        space: "O(n)",
        rating: "optimal",
        summary: "Store seen values -> indices in a hash map during a single pass, checking (target - num) before inserting.",
        whyImprove: "Trades O(n) extra memory for O(1) lookup per element, cutting total runtime from quadratic to linear."
      }
    ],
    cleanCodePrinciples: [
      "Use `enumerate()` / indexed loops cleanly instead of manual counter variables.",
      "Check if `complement` exists BEFORE inserting the current number so an element never pairs with itself.",
      "Name variables semantically (`seen`, `complement`, `idx`) rather than `m`, `d`, `k`."
    ],
    starterCode: {
      python: `def two_sum(nums: list[int], target: int) -> list[int]:
    # Try typing your approach here!
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []`,
      javascript: `function twoSum(nums, target) {
  // Try typing your approach here!
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] + nums[j] === target) {
        return [i, j];
      }
    }
  }
  return [];
}`,
      typescript: `function twoSum(nums: number[], target: number): number[] {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] + nums[j] === target) {
        return [i, j];
      }
    }
  }
  return [];
}`,
      java: `import java.util.*;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        for (int i = 0; i < nums.length; i++) {
            for (int j = i + 1; j < nums.length; j++) {
                if (nums[i] + nums[j] == target) {
                    return new int[] { i, j };
                }
            }
        }
        return new int[] {};
    }
}`,
      cpp: `#include <vector>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        for (int i = 0; i < nums.size(); i++) {
            for (int j = i + 1; j < nums.size(); j++) {
                if (nums[i] + nums[j] == target) {
                    return {i, j};
                }
            }
        }
        return {};
    }
};`,
      go: `func twoSum(nums []int, target int) []int {
    for i := 0; i < len(nums); i++ {
        for j := i + 1; j < len(nums); j++ {
            if nums[i]+nums[j] == target {
                return []int{i, j}
            }
        }
    }
    return nil
}`,
      rust: `impl Solution {
    pub fn two_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {
        for i in 0..nums.len() {
            for j in (i + 1)..nums.len() {
                if nums[i] + nums[j] == target {
                    return vec![i as i32, j as i32];
                }
            }
        }
        vec![]
    }
}`
    },
    optimalCode: {
      python: `def two_sum(nums: list[int], target: int) -> list[int]:
    """Single-pass hash map storing value -> index."""
    seen: dict[int, int] = {}

    for index, value in enumerate(nums):
        complement = target - value
        if complement in seen:
            return [seen[complement], index]
        seen[value] = index

    return []`,
      javascript: `function twoSum(nums, target) {
  const seen = new Map(); // value -> index

  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (seen.has(complement)) {
      return [seen.get(complement), i];
    }
    seen.set(nums[i], i);
  }

  return [];
}`,
      typescript: `function twoSum(nums: number[], target: number): number[] {
  const seen = new Map<number, number>();

  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    const matchIndex = seen.get(complement);
    if (matchIndex !== undefined) {
      return [matchIndex, i];
    }
    seen.set(nums[i], i);
  }

  return [];
}`,
      java: `import java.util.HashMap;
import java.util.Map;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();

        for (int i = 0; i < nums.length; i++) {
            int complement = target - nums[i];
            if (seen.containsKey(complement)) {
                return new int[] { seen.get(complement), i };
            }
            seen.put(nums[i], i);
        }

        return new int[] {};
    }
}`,
      cpp: `#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> seen;
        seen.reserve(nums.size());

        for (int i = 0; i < static_cast<int>(nums.size()); i++) {
            int complement = target - nums[i];
            auto it = seen.find(complement);
            if (it != seen.end()) {
                return {it->second, i};
            }
            seen[nums[i]] = i;
        }

        return {};
    }
};`,
      go: `func twoSum(nums []int, target int) []int {
    seen := make(map[int]int, len(nums))

    for i, value := range nums {
        complement := target - value
        if matchIdx, ok := seen[complement]; ok {
            return []int{matchIdx, i}
        }
        seen[value] = i
    }

    return nil
}`,
      rust: `use std::collections::HashMap;

impl Solution {
    pub fn two_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {
        let mut seen = HashMap::with_capacity(nums.len());

        for (i, &value) in nums.iter().enumerate() {
            let complement = target - value;
            if let Some(&match_idx) = seen.get(&complement) {
                return vec![match_idx as i32, i as i32];
            }
            seen.insert(value, i);
        }

        vec![]
    }
}`
    },
    tests: [
      { label: "Standard pair", args: [[2, 7, 11, 15], 9], expected: [0, 1], fnPython: "two_sum", fnJs: "twoSum" },
      { label: "Non-adjacent pair", args: [[3, 2, 4], 6], expected: [1, 2], fnPython: "two_sum", fnJs: "twoSum" },
      { label: "Duplicate values", args: [[3, 3], 6], expected: [0, 1], fnPython: "two_sum", fnJs: "twoSum" }
    ]
  },
  {
    id: "best-time-stock",
    title: "121. Best Time to Buy and Sell Stock",
    difficulty: "Easy",
    category: "Greedy / Sliding Window",
    tags: ["Kadane Variant", "Running Minimum", "Greedy", "O(1) Space"],
    constraints: [
      "1 <= prices.length <= 10^5",
      "0 <= prices[i] <= 10^4"
    ],
    targetComplexity: { time: "O(n)", space: "O(1)", budget: "n <= 10^5 requires O(n) or O(n log n)" },
    statement: `You are given an array <code>prices</code> where <code>prices[i]</code> is the price of a given stock on the <code>i<sup>th</sup></code> day.<br><br>You want to maximize your profit by choosing a <strong>single day</strong> to buy one stock and choosing a <strong>different day in the future</strong> to sell that stock. Return the maximum profit you can achieve. If you cannot achieve any profit, return <code>0</code>.`,
    examples: [
      { input: "prices = [7, 1, 5, 3, 6, 4]", output: "5", explanation: "Buy on day 2 (price = 1) and sell on day 5 (price = 6), profit = 6 - 1 = 5." },
      { input: "prices = [7, 6, 4, 3, 1]", output: "0", explanation: "Prices only fall; no profitable transaction exists." }
    ],
    whatItActuallyAsks: {
      coreQuestion: "If I sell today, what was the cheapest price available on any earlier day?",
      mentalModel: "Maintain a running minimum (best buy price so far) as you walk forward through time.",
      whyNaiveFails: "Testing every (buy_day, sell_day) pair checks up to 5 billion pairs when n = 10^5.",
      keyInsight: "You don't need to remember all past days—only the lowest price seen before today. At each day, either today is a new lowest buy price, or selling today beats your best profit so far."
    },
    approaches: [
      {
        name: "Nested Buy/Sell Pair Loop",
        pattern: "nested-loops",
        time: "O(n²)",
        space: "O(1)",
        rating: "suboptimal",
        summary: "Check every future sell price for every possible buy day.",
        whyImprove: "Fails at n = 10^5 (~5 × 10^9 steps). Recomputes past minimums over and over."
      },
      {
        name: "Single-Pass Running Minimum (Optimal)",
        pattern: "greedy-running-min",
        time: "O(n)",
        space: "O(1)",
        rating: "optimal",
        summary: "Track `min_price` so far and update `max_profit = max(max_profit, price - min_price)`.",
        whyImprove: "One pass, constant memory, and reads almost like English."
      }
    ],
    cleanCodePrinciples: [
      "Track state with two clear scalars: `min_price` and `max_profit`.",
      "Avoid `if min_price > price: ... else: ...` nesting when `min()` / `max()` or a clean guard expresses the invariant directly.",
      "Initialize `min_price` to infinity or `prices[0]` safely without assuming magic upper bounds."
    ],
    starterCode: {
      python: `def max_profit(prices: list[int]) -> int:
    best = 0
    for buy in range(len(prices)):
        for sell in range(buy + 1, len(prices)):
            best = max(best, prices[sell] - prices[buy])
    return best`,
      javascript: `function maxProfit(prices) {
  let best = 0;
  for (let buy = 0; buy < prices.length; buy++) {
    for (let sell = buy + 1; sell < prices.length; sell++) {
      best = Math.max(best, prices[sell] - prices[buy]);
    }
  }
  return best;
}`,
      typescript: `function maxProfit(prices: number[]): number {
  let best = 0;
  for (let buy = 0; buy < prices.length; buy++) {
    for (let sell = buy + 1; sell < prices.length; sell++) {
      best = Math.max(best, prices[sell] - prices[buy]);
    }
  }
  return best;
}`,
      java: `class Solution {
    public int maxProfit(int[] prices) {
        int best = 0;
        for (int buy = 0; buy < prices.length; buy++) {
            for (int sell = buy + 1; sell < prices.length; sell++) {
                best = Math.max(best, prices[sell] - prices[buy]);
            }
        }
        return best;
    }
}`,
      cpp: `#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int best = 0;
        for (int i = 0; i < prices.size(); i++) {
            for (int j = i + 1; j < prices.size(); j++) {
                best = max(best, prices[j] - prices[i]);
            }
        }
        return best;
    }
};`,
      go: `func maxProfit(prices []int) int {
    best := 0
    for i := 0; i < len(prices); i++ {
        for j := i + 1; j < len(prices); j++ {
            if prices[j]-prices[i] > best {
                best = prices[j] - prices[i]
            }
        }
    }
    return best
}`,
      rust: `impl Solution {
    pub fn max_profit(prices: Vec<i32>) -> i32 {
        let mut best = 0;
        for i in 0..prices.len() {
            for j in (i + 1)..prices.len() {
                best = best.max(prices[j] - prices[i]);
            }
        }
        best
    }
}`
    },
    optimalCode: {
      python: `def max_profit(prices: list[int]) -> int:
    """Single-pass greedy tracking the lowest buy price seen so far."""
    min_price = float("inf")
    best_profit = 0

    for price in prices:
        min_price = min(min_price, price)
        best_profit = max(best_profit, price - min_price)

    return best_profit`,
      javascript: `function maxProfit(prices) {
  let minPrice = Infinity;
  let bestProfit = 0;

  for (const price of prices) {
    minPrice = Math.min(minPrice, price);
    bestProfit = Math.max(bestProfit, price - minPrice);
  }

  return bestProfit;
}`,
      typescript: `function maxProfit(prices: number[]): number {
  let minPrice = Infinity;
  let bestProfit = 0;

  for (const price of prices) {
    minPrice = Math.min(minPrice, price);
    bestProfit = Math.max(bestProfit, price - minPrice);
  }

  return bestProfit;
}`,
      java: `class Solution {
    public int maxProfit(int[] prices) {
        int minPrice = Integer.MAX_VALUE;
        int bestProfit = 0;

        for (int price : prices) {
            minPrice = Math.min(minPrice, price);
            bestProfit = Math.max(bestProfit, price - minPrice);
        }

        return bestProfit;
    }
}`,
      cpp: `#include <algorithm>
#include <limits>
#include <vector>
using namespace std;

class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int minPrice = numeric_limits<int>::max();
        int bestProfit = 0;

        for (int price : prices) {
            minPrice = min(minPrice, price);
            bestProfit = max(bestProfit, price - minPrice);
        }

        return bestProfit;
    }
};`,
      go: `import "math"

func maxProfit(prices []int) int {
    minPrice := math.MaxInt
    bestProfit := 0

    for _, price := range prices {
        if price < minPrice {
            minPrice = price
        } else if price-minPrice > bestProfit {
            bestProfit = price - minPrice
        }
    }

    return bestProfit
}`,
      rust: `impl Solution {
    pub fn max_profit(prices: Vec<i32>) -> i32 {
        let mut min_price = i32::MAX;
        let mut best_profit = 0;

        for price in prices {
            min_price = min_price.min(price);
            best_profit = best_profit.max(price - min_price);
        }

        best_profit
    }
}`
    },
    tests: [
      { label: "Rising then peak", args: [[7, 1, 5, 3, 6, 4]], expected: 5, fnPython: "max_profit", fnJs: "maxProfit" },
      { label: "Strictly decreasing", args: [[7, 6, 4, 3, 1]], expected: 0, fnPython: "max_profit", fnJs: "maxProfit" }
    ]
  },
  {
    id: "longest-substring",
    title: "3. Longest Substring Without Repeating Characters",
    difficulty: "Medium",
    category: "Sliding Window",
    tags: ["Sliding Window", "Hash Map", "Two Pointers", "String"],
    constraints: [
      "0 <= s.length <= 5 * 10^4",
      "s consists of English letters, digits, symbols and spaces."
    ],
    targetComplexity: { time: "O(n)", space: "O(min(n, m))", budget: "n <= 5*10^4 requires O(n)" },
    statement: `Given a string <code>s</code>, find the length of the <strong>longest substring</strong> without repeating characters.`,
    examples: [
      { input: 's = "abcabcbb"', output: "3", explanation: 'The answer is "abc", with length 3.' },
      { input: 's = "bbbbb"', output: "1", explanation: 'The answer is "b", with length 1.' },
      { input: 's = "pwwkew"', output: "3", explanation: 'The answer is "wke", with length 3.' }
    ],
    whatItActuallyAsks: {
      coreQuestion: "Maintain the widest valid window [left, right] where every character inside has frequency 1.",
      mentalModel: "Stretch the right edge forward. The moment a duplicate enters, jump or shrink the left edge past the previous occurrence of that character.",
      whyNaiveFails: "Generating every substring (O(n²)) and validating uniqueness (O(n) or O(n) set rebuilds) climbs to O(n³) or O(n²).",
      keyInsight: "If s[left..right-1] already has unique characters, you never need to move `left` backwards! Storing each character's last seen index lets `left` jump directly in O(1)."
    },
    approaches: [
      {
        name: "Check All Substrings",
        pattern: "nested-loops",
        time: "O(n²) – O(n³)",
        space: "O(min(n, m))",
        rating: "suboptimal",
        summary: "Try every start index i and scan forward until a repeat appears.",
        whyImprove: "Re-scans overlapping prefixes for every starting index."
      },
      {
        name: "Sliding Window + Last-Seen Index Map (Optimal)",
        pattern: "sliding-window",
        time: "O(n)",
        space: "O(min(n, m))",
        rating: "optimal",
        summary: "Move `right` through the string once; jump `left = max(left, last_seen[ch] + 1)` on collision.",
        whyImprove: "Each character is visited once (even fewer steps than shrinking one-by-one with a Set)."
      }
    ],
    cleanCodePrinciples: [
      "Always guard `left = max(left, last_seen[ch] + 1)` so `left` never moves backward past an already-excluded duplicate.",
      "Compute window size cleanly as `right - left + 1`.",
      "Avoid creating sliced substrings inside the loop; work strictly with indices."
    ],
    starterCode: {
      python: `def length_of_longest_substring(s: str) -> int:
    best = 0
    for i in range(len(s)):
        seen = set()
        for j in range(i, len(s)):
            if s[j] in seen:
                break
            seen.add(s[j])
            best = max(best, j - i + 1)
    return best`,
      javascript: `function lengthOfLongestSubstring(s) {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const seen = new Set();
    for (let j = i; j < s.length; j++) {
      if (seen.has(s[j])) break;
      seen.add(s[j]);
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
      typescript: `function lengthOfLongestSubstring(s: string): number {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const seen = new Set<string>();
    for (let j = i; j < s.length; j++) {
      if (seen.has(s[j])) break;
      seen.add(s[j]);
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
      java: `import java.util.*;

class Solution {
    public int lengthOfLongestSubstring(String s) {
        int best = 0;
        for (int i = 0; i < s.length(); i++) {
            Set<Character> seen = new HashSet<>();
            for (int j = i; j < s.length(); j++) {
                if (!seen.add(s.charAt(j))) break;
                best = Math.max(best, j - i + 1);
            }
        }
        return best;
    }
}`,
      cpp: `#include <algorithm>
#include <string>
#include <unordered_set>
using namespace std;

class Solution {
public:
    int lengthOfLongestSubstring(string s) {
        int best = 0;
        for (int i = 0; i < s.size(); i++) {
            unordered_set<char> seen;
            for (int j = i; j < s.size(); j++) {
                if (seen.count(s[j])) break;
                seen.insert(s[j]);
                best = max(best, j - i + 1);
            }
        }
        return best;
    }
};`,
      go: `func lengthOfLongestSubstring(s string) int {
    best := 0
    for i := 0; i < len(s); i++ {
        seen := map[byte]bool{}
        for j := i; j < len(s); j++ {
            if seen[s[j]] {
                break
            }
            seen[s[j]] = true
            if j-i+1 > best {
                best = j - i + 1
            }
        }
    }
    return best
}`,
      rust: `use std::collections::HashSet;

impl Solution {
    pub fn length_of_longest_substring(s: String) -> i32 {
        let bytes = s.as_bytes();
        let mut best = 0;
        for i in 0..bytes.len() {
            let mut seen = HashSet::new();
            for j in i..bytes.len() {
                if !seen.insert(bytes[j]) {
                    break;
                }
                best = best.max(j - i + 1);
            }
        }
        best as i32
    }
}`
    },
    optimalCode: {
      python: `def length_of_longest_substring(s: str) -> int:
    """Sliding window that jumps left directly past duplicate characters."""
    last_seen: dict[str, int] = {}
    left = 0
    best = 0

    for right, ch in enumerate(s):
        if ch in last_seen and last_seen[ch] >= left:
            left = last_seen[ch] + 1
        last_seen[ch] = right
        best = max(best, right - left + 1)

    return best`,
      javascript: `function lengthOfLongestSubstring(s) {
  const lastSeen = new Map();
  let left = 0;
  let best = 0;

  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (lastSeen.has(ch) && lastSeen.get(ch) >= left) {
      left = lastSeen.get(ch) + 1;
    }
    lastSeen.set(ch, right);
    best = Math.max(best, right - left + 1);
  }

  return best;
}`,
      typescript: `function lengthOfLongestSubstring(s: string): number {
  const lastSeen = new Map<string, number>();
  let left = 0;
  let best = 0;

  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    const prev = lastSeen.get(ch);
    if (prev !== undefined && prev >= left) {
      left = prev + 1;
    }
    lastSeen.set(ch, right);
    best = Math.max(best, right - left + 1);
  }

  return best;
}`,
      java: `import java.util.HashMap;
import java.util.Map;

class Solution {
    public int lengthOfLongestSubstring(String s) {
        Map<Character, Integer> lastSeen = new HashMap<>();
        int left = 0;
        int best = 0;

        for (int right = 0; right < s.length(); right++) {
            char ch = s.charAt(right);
            if (lastSeen.containsKey(ch) && lastSeen.get(ch) >= left) {
                left = lastSeen.get(ch) + 1;
            }
            lastSeen.put(ch, right);
            best = Math.max(best, right - left + 1);
        }

        return best;
    }
}`,
      cpp: `#include <algorithm>
#include <array>
#include <string>
using namespace std;

class Solution {
public:
    int lengthOfLongestSubstring(string s) {
        array<int, 256> lastSeen;
        lastSeen.fill(-1);

        int left = 0;
        int best = 0;

        for (int right = 0; right < static_cast<int>(s.size()); right++) {
            unsigned char ch = static_cast<unsigned char>(s[right]);
            if (lastSeen[ch] >= left) {
                left = lastSeen[ch] + 1;
            }
            lastSeen[ch] = right;
            best = max(best, right - left + 1);
        }

        return best;
    }
};`,
      go: `func lengthOfLongestSubstring(s string) int {
    lastSeen := make(map[byte]int)
    left := 0
    best := 0

    for right := 0; right < len(s); right++ {
        ch := s[right]
        if prev, ok := lastSeen[ch]; ok && prev >= left {
            left = prev + 1
        }
        lastSeen[ch] = right
        if right-left+1 > best {
            best = right - left + 1
        }
    }

    return best
}`,
      rust: `impl Solution {
    pub fn length_of_longest_substring(s: String) -> i32 {
        let mut last_seen = [-1_i32; 256];
        let mut left: i32 = 0;
        let mut best: i32 = 0;

        for (right, &byte) in s.as_bytes().iter().enumerate() {
            let idx = byte as usize;
            let right_i32 = right as i32;
            if last_seen[idx] >= left {
                left = last_seen[idx] + 1;
            }
            last_seen[idx] = right_i32;
            best = best.max(right_i32 - left + 1);
        }

        best
    }
}`
    },
    tests: [
      { label: "Repeating cycle", args: ["abcabcbb"], expected: 3, fnPython: "length_of_longest_substring", fnJs: "lengthOfLongestSubstring" },
      { label: "All identical", args: ["bbbbb"], expected: 1, fnPython: "length_of_longest_substring", fnJs: "lengthOfLongestSubstring" },
      { label: "Window jump case", args: ["pwwkew"], expected: 3, fnPython: "length_of_longest_substring", fnJs: "lengthOfLongestSubstring" }
    ]
  },
  {
    id: "container-most-water",
    title: "11. Container With Most Water",
    difficulty: "Medium",
    category: "Two Pointers",
    tags: ["Two Pointers", "Greedy", "Array"],
    constraints: [
      "2 <= height.length <= 10^5",
      "0 <= height[i] <= 10^4"
    ],
    targetComplexity: { time: "O(n)", space: "O(1)", budget: "n <= 10^5 requires O(n)" },
    statement: `You are given an integer array <code>height</code> of length <code>n</code>. Find two lines that together with the x-axis form a container, such that the container contains the most water.<br><br>Return the maximum amount of water a container can store.`,
    examples: [
      { input: "height = [1,8,6,2,5,4,8,3,7]", output: "49", explanation: "Lines at index 1 (height 8) and 8 (height 7) give min(8, 7) * (8 - 1) = 49." }
    ],
    whatItActuallyAsks: {
      coreQuestion: "Maximize width × min(leftHeight, rightHeight) without checking all pairs.",
      mentalModel: "Start with the widest possible container (0 and n-1). To ever beat the current area as width shrinks, you MUST find a taller limiting wall.",
      whyNaiveFails: "Nested loops check O(n²) pairs even though moving the taller pointer inward can NEVER increase the area.",
      keyInsight: "Area is bottlenecked by the shorter wall: min(h[L], h[R]). Moving the taller wall inward shrinks width AND cannot raise the min height—so discard the shorter wall!"
    },
    approaches: [
      {
        name: "All Pairs Brute Force",
        pattern: "nested-loops",
        time: "O(n²)",
        space: "O(1)",
        rating: "suboptimal",
        summary: "Compute area for every pair (i, j).",
        whyImprove: "Explodes on n = 10^5."
      },
      {
        name: "Converging Two Pointers (Optimal)",
        pattern: "two-pointers",
        time: "O(n)",
        space: "O(1)",
        rating: "optimal",
        summary: "Place pointers at both ends and always advance the shorter wall inward.",
        whyImprove: "Eliminates dominated pairs safely in one O(n) pass."
      }
    ],
    cleanCodePrinciples: [
      "Separate area calculation (`width * min_height`) clearly before moving pointers.",
      "Avoid redundant checks after the loop; update `best` inside the single `while left < right` loop."
    ],
    starterCode: {
      python: `def max_area(height: list[int]) -> int:
    best = 0
    for i in range(len(height)):
        for j in range(i + 1, len(height)):
            best = max(best, (j - i) * min(height[i], height[j]))
    return best`,
      javascript: `function maxArea(height) {
  let best = 0;
  for (let i = 0; i < height.length; i++) {
    for (let j = i + 1; j < height.length; j++) {
      best = Math.max(best, (j - i) * Math.min(height[i], height[j]));
    }
  }
  return best;
}`,
      typescript: `function maxArea(height: number[]): number {
  let left = 0;
  let right = height.length - 1;
  let best = 0;
  while (left < right) {
    best = Math.max(best, (right - left) * Math.min(height[left], height[right]));
    if (height[left] < height[right]) left++;
    else right--;
  }
  return best;
}`,
      java: `class Solution {
    public int maxArea(int[] height) {
        int best = 0;
        for (int i = 0; i < height.length; i++) {
            for (int j = i + 1; j < height.length; j++) {
                best = Math.max(best, (j - i) * Math.min(height[i], height[j]));
            }
        }
        return best;
    }
}`,
      cpp: `#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxArea(vector<int>& height) {
        int best = 0;
        for (int i = 0; i < height.size(); i++) {
            for (int j = i + 1; j < height.size(); j++) {
                best = max(best, (j - i) * min(height[i], height[j]));
            }
        }
        return best;
    }
};`,
      go: `func maxArea(height []int) int {
    best := 0
    for i := 0; i < len(height); i++ {
        for j := i + 1; j < len(height); j++ {
            h := height[i]
            if height[j] < h {
                h = height[j]
            }
            if (j-i)*h > best {
                best = (j - i) * h
            }
        }
    }
    return best
}`,
      rust: `impl Solution {
    pub fn max_area(height: Vec<i32>) -> i32 {
        let mut best = 0;
        for i in 0..height.len() {
            for j in (i + 1)..height.len() {
                let area = ((j - i) as i32) * height[i].min(height[j]);
                best = best.max(area);
            }
        }
        best
    }
}`
    },
    optimalCode: {
      python: `def max_area(height: list[int]) -> int:
    """Two-pointer inward sweep eliminating dominated shorter walls."""
    left, right = 0, len(height) - 1
    best = 0

    while left < right:
        width = right - left
        limiting_height = min(height[left], height[right])
        best = max(best, width * limiting_height)

        if height[left] < height[right]:
            left += 1
        else:
            right -= 1

    return best`,
      javascript: `function maxArea(height) {
  let left = 0;
  let right = height.length - 1;
  let best = 0;

  while (left < right) {
    const width = right - left;
    const limitingHeight = Math.min(height[left], height[right]);
    best = Math.max(best, width * limitingHeight);

    if (height[left] < height[right]) {
      left++;
    } else {
      right--;
    }
  }

  return best;
}`,
      typescript: `function maxArea(height: number[]): number {
  let left = 0;
  let right = height.length - 1;
  let best = 0;

  while (left < right) {
    const width = right - left;
    const limitingHeight = Math.min(height[left], height[right]);
    best = Math.max(best, width * limitingHeight);

    if (height[left] < height[right]) {
      left++;
    } else {
      right--;
    }
  }

  return best;
}`,
      java: `class Solution {
    public int maxArea(int[] height) {
        int left = 0, right = height.length - 1;
        int best = 0;

        while (left < right) {
            int width = right - left;
            int limitingHeight = Math.min(height[left], height[right]);
            best = Math.max(best, width * limitingHeight);

            if (height[left] < height[right]) {
                left++;
            } else {
                right--;
            }
        }

        return best;
    }
}`,
      cpp: `#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxArea(vector<int>& height) {
        int left = 0;
        int right = static_cast<int>(height.size()) - 1;
        int best = 0;

        while (left < right) {
            int width = right - left;
            int limitingHeight = min(height[left], height[right]);
            best = max(best, width * limitingHeight);

            if (height[left] < height[right]) {
                left++;
            } else {
                right--;
            }
        }

        return best;
    }
};`,
      go: `func maxArea(height []int) int {
    left, right := 0, len(height)-1
    best := 0

    for left < right {
        width := right - left
        limitingHeight := height[left]
        if height[right] < limitingHeight {
            limitingHeight = height[right]
        }
        if width*limitingHeight > best {
            best = width * limitingHeight
        }

        if height[left] < height[right] {
            left++
        } else {
            right--
        }
    }

    return best
}`,
      rust: `impl Solution {
    pub fn max_area(height: Vec<i32>) -> i32 {
        let mut left = 0usize;
        let mut right = height.len().saturating_sub(1);
        let mut best = 0;

        while left < right {
            let width = (right - left) as i32;
            let limiting_height = height[left].min(height[right]);
            best = best.max(width * limiting_height);

            if height[left] < height[right] {
                left += 1;
            } else {
                right -= 1;
            }
        }

        best
    }
}`
    },
    tests: [
      { label: "Classic example", args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expected: 49, fnPython: "max_area", fnJs: "maxArea" },
      { label: "Two lines", args: [[1, 1]], expected: 1, fnPython: "max_area", fnJs: "maxArea" }
    ]
  },
  {
    id: "house-robber",
    title: "198. House Robber",
    difficulty: "Medium",
    category: "Dynamic Programming",
    tags: ["DP", "Recursion to Iteration", "Space Optimization"],
    constraints: [
      "1 <= nums.length <= 100",
      "0 <= nums[i] <= 400"
    ],
    targetComplexity: { time: "O(n)", space: "O(1)", budget: "n <= 100 (but avoid O(2^n) recursion)" },
    statement: `You are a professional robber planning to rob houses along a street. Each house has a certain amount of money stashed, the only constraint stopping you from robbing each of them is that <strong>adjacent houses have security systems connected</strong>.<br><br>Given an integer array <code>nums</code> representing the amount of money of each house, return the maximum amount of money you can rob tonight <strong>without alerting the police</strong>.`,
    examples: [
      { input: "nums = [1, 2, 3, 1]", output: "4", explanation: "Rob house 0 (1) and house 2 (3), total = 4." },
      { input: "nums = [2, 7, 9, 3, 1]", output: "12", explanation: "Rob house 0 (2), house 2 (9), and house 4 (1), total = 12." }
    ],
    whatItActuallyAsks: {
      coreQuestion: "At house i, choose the better of: (skip house i and keep dp[i-1]) OR (rob house i + dp[i-2]).",
      mentalModel: "Every DP state only depends on the last TWO answers, not the entire array.",
      whyNaiveFails: "Plain recursion `rob(i) = max(rob(i-1), nums[i] + rob(i-2))` recomputes the same subproblems exponentially in O(2^n) time.",
      keyInsight: "Because each step only looks at `prev1` (i-1) and `prev2` (i-2), you can compress the entire DP table into two rolling variables in O(1) space!"
    },
    approaches: [
      {
        name: "Plain Branching Recursion",
        pattern: "branching-recursion",
        time: "O(2^n)",
        space: "O(n)",
        rating: "suboptimal",
        summary: "Recursively branch between robbing or skipping each index without caching.",
        whyImprove: "Exponential blowup: even at n = 50, 2^50 > 10^15 calls will hang forever."
      },
      {
        name: "Rolling-Variable DP (Optimal)",
        pattern: "dp-rolling",
        time: "O(n)",
        space: "O(1)",
        rating: "optimal",
        summary: "Track `prev2` and `prev1` iteratively across the array.",
        whyImprove: "Linear time and zero extra array or call-stack memory."
      }
    ],
    cleanCodePrinciples: [
      "Name rolling state variables clearly (`prev_two`, `prev_one` or `skip`, `take`) instead of `a, b, c`.",
      "Use tuple unpacking or explicit `next_best` temporary to prevent accidental state overwrite."
    ],
    starterCode: {
      python: `def rob(nums: list[int]) -> int:
    # Naive recursion — notice the exponential complexity!
    def solve(i: int) -> int:
        if i >= len(nums):
            return 0
        return max(nums[i] + solve(i + 2), solve(i + 1))

    return solve(0)`,
      javascript: `function rob(nums) {
  function solve(i) {
    if (i >= nums.length) return 0;
    return Math.max(nums[i] + solve(i + 2), solve(i + 1));
  }
  return solve(0);
}`,
      typescript: `function rob(nums: number[]): number {
  function solve(i: number): number {
    if (i >= nums.length) return 0;
    return Math.max(nums[i] + solve(i + 2), solve(i + 1));
  }
  return solve(0);
}`,
      java: `class Solution {
    public int rob(int[] nums) {
        return solve(nums, 0);
    }
    private int solve(int[] nums, int i) {
        if (i >= nums.length) return 0;
        return Math.max(nums[i] + solve(nums, i + 2), solve(nums, i + 1));
    }
}`,
      cpp: `#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    int solve(const vector<int>& nums, int i) {
        if (i >= nums.size()) return 0;
        return max(nums[i] + solve(nums, i + 2), solve(nums, i + 1));
    }
public:
    int rob(vector<int>& nums) {
        return solve(nums, 0);
    }
};`,
      go: `func rob(nums []int) int {
    var solve func(int) int
    solve = func(i int) int {
        if i >= len(nums) {
            return 0
        }
        a := nums[i] + solve(i+2)
        b := solve(i + 1)
        if a > b {
            return a
        }
        return b
    }
    return solve(0)
}`,
      rust: `impl Solution {
    pub fn rob(nums: Vec<i32>) -> i32 {
        fn solve(nums: &[i32], i: usize) -> i32 {
            if i >= nums.len() {
                return 0;
            }
            (nums[i] + solve(nums, i + 2)).max(solve(nums, i + 1))
        }
        solve(&nums, 0)
    }
}`
    },
    optimalCode: {
      python: `def rob(nums: list[int]) -> int:
    """Bottom-up rolling DP keeping only the previous two optimal totals."""
    prev_two = 0
    prev_one = 0

    for amount in nums:
        current_best = max(prev_one, prev_two + amount)
        prev_two = prev_one
        prev_one = current_best

    return prev_one`,
      javascript: `function rob(nums) {
  let prevTwo = 0;
  let prevOne = 0;

  for (const amount of nums) {
    const currentBest = Math.max(prevOne, prevTwo + amount);
    prevTwo = prevOne;
    prevOne = currentBest;
  }

  return prevOne;
}`,
      typescript: `function rob(nums: number[]): number {
  let prevTwo = 0;
  let prevOne = 0;

  for (const amount of nums) {
    const currentBest = Math.max(prevOne, prevTwo + amount);
    prevTwo = prevOne;
    prevOne = currentBest;
  }

  return prevOne;
}`,
      java: `class Solution {
    public int rob(int[] nums) {
        int prevTwo = 0;
        int prevOne = 0;

        for (int amount : nums) {
            int currentBest = Math.max(prevOne, prevTwo + amount);
            prevTwo = prevOne;
            prevOne = currentBest;
        }

        return prevOne;
    }
}`,
      cpp: `#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int rob(vector<int>& nums) {
        int prevTwo = 0;
        int prevOne = 0;

        for (int amount : nums) {
            int currentBest = max(prevOne, prevTwo + amount);
            prevTwo = prevOne;
            prevOne = currentBest;
        }

        return prevOne;
    }
};`,
      go: `func rob(nums []int) int {
    prevTwo, prevOne := 0, 0

    for _, amount := range nums {
        currentBest := prevOne
        if prevTwo+amount > currentBest {
            currentBest = prevTwo + amount
        }
        prevTwo = prevOne
        prevOne = currentBest
    }

    return prevOne
}`,
      rust: `impl Solution {
    pub fn rob(nums: Vec<i32>) -> i32 {
        let mut prev_two = 0;
        let mut prev_one = 0;

        for amount in nums {
            let current_best = prev_one.max(prev_two + amount);
            prev_two = prev_one;
            prev_one = current_best;
        }

        prev_one
    }
}`
    },
    tests: [
      { label: "4 houses", args: [[1, 2, 3, 1]], expected: 4, fnPython: "rob", fnJs: "rob" },
      { label: "5 houses", args: [[2, 7, 9, 3, 1]], expected: 12, fnPython: "rob", fnJs: "rob" }
    ]
  },
  {
    id: "valid-parentheses",
    title: "20. Valid Parentheses",
    difficulty: "Easy",
    category: "Stack",
    tags: ["Stack", "Matching Pairs", "String"],
    constraints: [
      "1 <= s.length <= 10^4",
      "s consists of parentheses only '()[]{}'."
    ],
    targetComplexity: { time: "O(n)", space: "O(n)", budget: "n <= 10^4 requires O(n)" },
    statement: `Given a string <code>s</code> containing just the characters <code>'('</code>, <code>')'</code>, <code>'{'</code>, <code>'}'</code>, <code>'['</code> and <code>']'</code>, determine if the input string is valid.<br><br>Open brackets must be closed by the same type of brackets, and in the correct order.`,
    examples: [
      { input: 's = "()[]{}"', output: "true" },
      { input: 's = "(]"', output: "false" },
      { input: 's = "([])"', output: "true" }
    ],
    whatItActuallyAsks: {
      coreQuestion: "Does every closing bracket match the MOST RECENTLY opened unmatched bracket?",
      mentalModel: "Last-In, First-Out (LIFO) nesting: the innermost open bracket must close first.",
      whyNaiveFails: "Repeatedly replacing `()` / `[]` / `{}` in a while-loop scans the whole string multiple times (O(n²)) and allocates new strings.",
      keyInsight: "Use a Stack + a small lookup map `{closing: opening}` (or `{opening: closing}`). A lookup map eliminates giant `if/elif/else` chains and keeps the code tiny and bug-free."
    },
    approaches: [
      {
        name: "Repeated String Replacement",
        pattern: "string-replace-loop",
        time: "O(n²)",
        space: "O(n)",
        rating: "suboptimal",
        summary: "Keep stripping `()`, `[]`, `{}` until the string stops changing.",
        whyImprove: "Each pass copies strings in O(n) up to n/2 times."
      },
      {
        name: "Stack + Bracket Map (Optimal)",
        pattern: "stack",
        time: "O(n)",
        space: "O(n)",
        rating: "optimal",
        summary: "Push opening brackets (or expected closings) onto a stack and validate in one pass.",
        whyImprove: "Single linear scan, clean dictionary-driven matching, zero string allocations."
      }
    ],
    cleanCodePrinciples: [
      "Replace repetitive `if ch == ')' ... elif ch == ']' ...` branches with a mapping table `pairs = {')': '(', ']': '[', '}': '{'}`.",
      "Push expected closing brackets (or check empty stack early) to flatten nesting.",
      "Return `not stack` (or `stack.length === 0`) directly instead of `if len(stack) == 0: return True else: return False`."
    ],
    starterCode: {
      python: `def is_valid(s: str) -> bool:
    while "()" in s or "[]" in s or "{}" in s:
        s = s.replace("()", "").replace("[]", "").replace("{}", "")
    return s == ""`,
      javascript: `function isValid(s) {
  while (s.includes("()") || s.includes("[]") || s.includes("{}")) {
    s = s.replace("()", "").replace("[]", "").replace("{}", "");
  }
  return s === "";
}`,
      typescript: `function isValid(s: string): boolean {
  while (s.includes("()") || s.includes("[]") || s.includes("{}")) {
    s = s.replace("()", "").replace("[]", "").replace("{}", "");
  }
  return s === "";
}`,
      java: `import java.util.*;

class Solution {
    public boolean isValid(String s) {
        Stack<Character> stack = new Stack<>();
        for (char ch : s.toCharArray()) {
            if (ch == '(' || ch == '[' || ch == '{') {
                stack.push(ch);
            } else {
                if (stack.isEmpty()) return false;
                char top = stack.pop();
                if (ch == ')' && top != '(') return false;
                if (ch == ']' && top != '[') return false;
                if (ch == '}' && top != '{') return false;
            }
        }
        return stack.isEmpty();
    }
}`,
      cpp: `#include <stack>
#include <string>
using namespace std;

class Solution {
public:
    bool isValid(string s) {
        stack<char> st;
        for (char ch : s) {
            if (ch == '(' || ch == '[' || ch == '{') st.push(ch);
            else {
                if (st.empty()) return false;
                char top = st.top(); st.pop();
                if ((ch == ')' && top != '(') || (ch == ']' && top != '[') || (ch == '}' && top != '{'))
                    return false;
            }
        }
        return st.empty();
    }
};`,
      go: `func isValid(s string) bool {
    stack := []rune{}
    for _, ch := range s {
        if ch == '(' || ch == '[' || ch == '{' {
            stack = append(stack, ch)
        } else {
            if len(stack) == 0 {
                return false
            }
            top := stack[len(stack)-1]
            stack = stack[:len(stack)-1]
            if (ch == ')' && top != '(') || (ch == ']' && top != '[') || (ch == '}' && top != '{') {
                return false
            }
        }
    }
    return len(stack) == 0
}`,
      rust: `impl Solution {
    pub fn is_valid(s: String) -> bool {
        let mut stack = Vec::new();
        for ch in s.chars() {
            match ch {
                '(' | '[' | '{' => stack.push(ch),
                ')' => if stack.pop() != Some('(') { return false; },
                ']' => if stack.pop() != Some('[') { return false; },
                '}' => if stack.pop() != Some('{') { return false; },
                _ => return false,
            }
        }
        stack.is_empty()
    }
}`
    },
    optimalCode: {
      python: `def is_valid(s: str) -> bool:
    """Stack storing expected closing brackets for clean O(n) validation."""
    expected_closing = {"(": ")", "[": "]", "{": "}"}
    stack: list[str] = []

    for ch in s:
        if ch in expected_closing:
            stack.append(expected_closing[ch])
        elif not stack or stack.pop() != ch:
            return False

    return not stack`,
      javascript: `function isValid(s) {
  const expectedClosing = { "(": ")", "[": "]", "{": "}" };
  const stack = [];

  for (const ch of s) {
    if (ch in expectedClosing) {
      stack.push(expectedClosing[ch]);
    } else if (stack.pop() !== ch) {
      return false;
    }
  }

  return stack.length === 0;
}`,
      typescript: `function isValid(s: string): boolean {
  const expectedClosing: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
  const stack: string[] = [];

  for (const ch of s) {
    if (ch in expectedClosing) {
      stack.push(expectedClosing[ch]);
    } else if (stack.pop() !== ch) {
      return false;
    }
  }

  return stack.length === 0;
}`,
      java: `import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;

class Solution {
    private static final Map<Character, Character> EXPECTED = Map.of(
        '(', ')',
        '[', ']',
        '{', '}'
    );

    public boolean isValid(String s) {
        Deque<Character> stack = new ArrayDeque<>();

        for (char ch : s.toCharArray()) {
            if (EXPECTED.containsKey(ch)) {
                stack.push(EXPECTED.get(ch));
            } else if (stack.isEmpty() || stack.pop() != ch) {
                return false;
            }
        }

        return stack.isEmpty();
    }
}`,
      cpp: `#include <stack>
#include <string>
#include <unordered_map>
using namespace std;

class Solution {
public:
    bool isValid(string s) {
        static const unordered_map<char, char> expected = {
            {'(', ')'}, {'[', ']'}, {'{', '}'}
        };
        stack<char> st;

        for (char ch : s) {
            auto it = expected.find(ch);
            if (it != expected.end()) {
                st.push(it->second);
            } else {
                if (st.empty() || st.top() != ch) return false;
                st.pop();
            }
        }

        return st.empty();
    }
};`,
      go: `func isValid(s string) bool {
    expected := map[rune]rune{'(': ')', '[': ']', '{': '}'}
    stack := make([]rune, 0, len(s))

    for _, ch := range s {
        if closeCh, isOpen := expected[ch]; isOpen {
            stack = append(stack, closeCh)
            continue
        }
        if len(stack) == 0 || stack[len(stack)-1] != ch {
            return false
        }
        stack = stack[:len(stack)-1]
    }

    return len(stack) == 0
}`,
      rust: `impl Solution {
    pub fn is_valid(s: String) -> bool {
        let mut stack = Vec::with_capacity(s.len());

        for ch in s.chars() {
            match ch {
                '(' => stack.push(')'),
                '[' => stack.push(']'),
                '{' => stack.push('}'),
                ')' | ']' | '}' if stack.pop() == Some(ch) => {}
                _ => return false,
            }
        }

        stack.is_empty()
    }
}`
    },
    tests: [
      { label: "Mixed valid", args: ["()[]{}"], expected: true, fnPython: "is_valid", fnJs: "isValid" },
      { label: "Nested valid", args: ["([])"], expected: true, fnPython: "is_valid", fnJs: "isValid" },
      { label: "Mismatched", args: ["(]"], expected: false, fnPython: "is_valid", fnJs: "isValid" }
    ]
  },
  {
    id: "binary-search-rotated",
    title: "33. Search in Rotated Sorted Array",
    difficulty: "Medium",
    category: "Binary Search",
    tags: ["Binary Search", "Sorted Half Invariant", "O(log n)"],
    constraints: [
      "1 <= nums.length <= 5000",
      "All values of nums are unique.",
      "nums is an ascending array that is possibly rotated.",
      "You must write an algorithm with O(log n) runtime complexity."
    ],
    targetComplexity: { time: "O(log n)", space: "O(1)", budget: "Explicitly requires O(log n)" },
    statement: `Given the sorted-then-rotated array <code>nums</code> of distinct integers and an integer <code>target</code>, return the index of <code>target</code> if it is in <code>nums</code>, or <code>-1</code> if it is not.<br><br>You must write an algorithm with <strong>O(log n)</strong> runtime complexity.`,
    examples: [
      { input: "nums = [4, 5, 6, 7, 0, 1, 2], target = 0", output: "4" },
      { input: "nums = [4, 5, 6, 7, 0, 1, 2], target = 3", output: "-1" }
    ],
    whatItActuallyAsks: {
      coreQuestion: "At least ONE half of [left..mid] or [mid..right] is ALWAYS strictly sorted. Which half is sorted, and does target lie inside it?",
      mentalModel: "Even after rotating a sorted array, splitting at `mid` gives one clean sorted half and one rotated half.",
      whyNaiveFails: "A linear scan (`for x in nums` or `nums.index(target)`) takes O(n) time, violating the mandatory O(log n) requirement.",
      keyInsight: "Check `nums[left] <= nums[mid]` to identify the sorted half. Once you know a half is sorted, a simple range check (`nums[left] <= target < nums[mid]`) tells you with 100% certainty which side to discard."
    },
    approaches: [
      {
        name: "Linear Scan / Built-in Search",
        pattern: "linear-scan",
        time: "O(n)",
        space: "O(1)",
        rating: "suboptimal",
        summary: "Walk through `nums` one by one until `target` is found.",
        whyImprove: "Simple, but explicitly violates the O(log n) constraint."
      },
      {
        name: "Modified Binary Search (Optimal)",
        pattern: "binary-search",
        time: "O(log n)",
        space: "O(1)",
        rating: "optimal",
        summary: "Identify which half around `mid` is sorted, then narrow bounds by half each step.",
        whyImprove: "Halves the search space every iteration—30 steps handle a billion items."
      }
    ],
    cleanCodePrinciples: [
      "Compute `mid = left + (right - left) // 2` to avoid integer overflow in C++/Java/Rust.",
      "Keep the condition symmetric: first check if the left half is sorted, else the right half MUST be sorted."
    ],
    starterCode: {
      python: `def search(nums: list[int], target: int) -> int:
    for i, val in enumerate(nums):
        if val == target:
            return i
    return -1`,
      javascript: `function search(nums, target) {
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === target) return i;
  }
  return -1;
}`,
      typescript: `function search(nums: number[], target: number): number {
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === target) return i;
  }
  return -1;
}`,
      java: `class Solution {
    public int search(int[] nums, int target) {
        for (int i = 0; i < nums.length; i++) {
            if (nums[i] == target) return i;
        }
        return -1;
    }
}`,
      cpp: `#include <vector>
using namespace std;

class Solution {
public:
    int search(vector<int>& nums, int target) {
        for (int i = 0; i < nums.size(); i++) {
            if (nums[i] == target) return i;
        }
        return -1;
    }
};`,
      go: `func search(nums []int, target int) int {
    for i, v := range nums {
        if v == target {
            return i
        }
    }
    return -1
}`,
      rust: `impl Solution {
    pub fn search(nums: Vec<i32>, target: i32) -> i32 {
        for (i, &v) in nums.iter().enumerate() {
            if v == target {
                return i as i32;
            }
        }
        -1
    }
}`
    },
    optimalCode: {
      python: `def search(nums: list[int], target: int) -> int:
    """Modified binary search exploiting the guaranteed sorted half."""
    left, right = 0, len(nums) - 1

    while left <= right:
        mid = left + (right - left) // 2
        if nums[mid] == target:
            return mid

        if nums[left] <= nums[mid]:  # Left half is sorted
            if nums[left] <= target < nums[mid]:
                right = mid - 1
            else:
                left = mid + 1
        else:  # Right half is sorted
            if nums[mid] < target <= nums[right]:
                left = mid + 1
            else:
                right = mid - 1

    return -1`,
      javascript: `function search(nums, target) {
  let left = 0;
  let right = nums.length - 1;

  while (left <= right) {
    const mid = left + ((right - left) >> 1);
    if (nums[mid] === target) return mid;

    if (nums[left] <= nums[mid]) {
      if (nums[left] <= target && target < nums[mid]) {
        right = mid - 1;
      } else {
        left = mid + 1;
      }
    } else {
      if (nums[mid] < target && target <= nums[right]) {
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }
  }

  return -1;
}`,
      typescript: `function search(nums: number[], target: number): number {
  let left = 0;
  let right = nums.length - 1;

  while (left <= right) {
    const mid = left + ((right - left) >> 1);
    if (nums[mid] === target) return mid;

    if (nums[left] <= nums[mid]) {
      if (nums[left] <= target && target < nums[mid]) {
        right = mid - 1;
      } else {
        left = mid + 1;
      }
    } else {
      if (nums[mid] < target && target <= nums[right]) {
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }
  }

  return -1;
}`,
      java: `class Solution {
    public int search(int[] nums, int target) {
        int left = 0, right = nums.length - 1;

        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] == target) return mid;

            if (nums[left] <= nums[mid]) {
                if (nums[left] <= target && target < nums[mid]) {
                    right = mid - 1;
                } else {
                    left = mid + 1;
                }
            } else {
                if (nums[mid] < target && target <= nums[right]) {
                    left = mid + 1;
                } else {
                    right = mid - 1;
                }
            }
        }

        return -1;
    }
}`,
      cpp: `#include <vector>
using namespace std;

class Solution {
public:
    int search(vector<int>& nums, int target) {
        int left = 0;
        int right = static_cast<int>(nums.size()) - 1;

        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] == target) return mid;

            if (nums[left] <= nums[mid]) {
                if (nums[left] <= target && target < nums[mid]) {
                    right = mid - 1;
                } else {
                    left = mid + 1;
                }
            } else {
                if (nums[mid] < target && target <= nums[right]) {
                    left = mid + 1;
                } else {
                    right = mid - 1;
                }
            }
        }

        return -1;
    }
};`,
      go: `func search(nums []int, target int) int {
    left, right := 0, len(nums)-1

    for left <= right {
        mid := left + (right-left)/2
        if nums[mid] == target {
            return mid
        }

        if nums[left] <= nums[mid] {
            if nums[left] <= target && target < nums[mid] {
                right = mid - 1
            } else {
                left = mid + 1
            }
        } else {
            if nums[mid] < target && target <= nums[right] {
                left = mid + 1
            } else {
                right = mid - 1
            }
        }
    }

    return -1
}`,
      rust: `impl Solution {
    pub fn search(nums: Vec<i32>, target: i32) -> i32 {
        let mut left: isize = 0;
        let mut right: isize = nums.len() as isize - 1;

        while left <= right {
            let mid = left + (right - left) / 2;
            let mid_val = nums[mid as usize];
            if mid_val == target {
                return mid as i32;
            }

            if nums[left as usize] <= mid_val {
                if nums[left as usize] <= target && target < mid_val {
                    right = mid - 1;
                } else {
                    left = mid + 1;
                }
            } else {
                if mid_val < target && target <= nums[right as usize] {
                    left = mid + 1;
                } else {
                    right = mid - 1;
                }
            }
        }

        -1
    }
}`
    },
    tests: [
      { label: "Target in rotated right", args: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4, fnPython: "search", fnJs: "search" },
      { label: "Missing target", args: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1, fnPython: "search", fnJs: "search" }
    ]
  },
  {
    id: "merge-intervals",
    title: "56. Merge Intervals",
    difficulty: "Medium",
    category: "Intervals & Sorting",
    tags: ["Sorting", "Intervals", "Greedy"],
    constraints: [
      "1 <= intervals.length <= 10^4",
      "intervals[i].length == 2",
      "0 <= start_i <= end_i <= 10^4"
    ],
    targetComplexity: { time: "O(n log n)", space: "O(n)", budget: "Sorting dominates at O(n log n)" },
    statement: `Given an array of <code>intervals</code> where <code>intervals[i] = [start<sub>i</sub>, end<sub>i</sub>]</code>, merge all overlapping intervals, and return an array of the non-overlapping intervals that cover all the intervals in the input.`,
    examples: [
      { input: "intervals = [[1,3],[2,6],[8,10],[15,18]]", output: "[[1,6],[8,10],[15,18]]", explanation: "[1,3] and [2,6] overlap and merge into [1,6]." },
      { input: "intervals = [[1,4],[4,5]]", output: "[[1,5]]", explanation: "Touching endpoints are considered overlapping." }
    ],
    whatItActuallyAsks: {
      coreQuestion: "Once sorted by start time, an interval can ONLY overlap with the most recently merged interval.",
      mentalModel: "Sort by start time so all potential overlaps become adjacent neighbors.",
      whyNaiveFails: "Comparing every interval with every other interval or repeatedly re-scanning merged lists creates O(n²) graph-like passes.",
      keyInsight: "Sorting by `start` establishes monotonicity: if `current.start <= last_merged.end`, extend `last_merged.end = max(last_merged.end, current.end)`. Otherwise start a new block."
    },
    approaches: [
      {
        name: "Unsorted Pairwise Merging",
        pattern: "nested-loops",
        time: "O(n²)",
        space: "O(n)",
        rating: "suboptimal",
        summary: "Repeatedly scan for overlapping pairs across the array.",
        whyImprove: "Without sorting, overlaps can be scattered anywhere."
      },
      {
        name: "Sort by Start + Single Linear Merge (Optimal)",
        pattern: "sort-and-scan",
        time: "O(n log n)",
        space: "O(n)",
        rating: "optimal",
        summary: "Sort intervals by start coordinate, then merge into an output list in one O(n) pass.",
        whyImprove: "Optimal lower bound for general interval merging."
      }
    ],
    cleanCodePrinciples: [
      "Avoid mutating the caller's input intervals in-place if clean functional behavior is desired (copy `[start, end]` when pushing).",
      "Check `not merged or start > merged[-1][1]` to keep the merge vs append branches crystal clear."
    ],
    starterCode: {
      python: `def merge(intervals: list[list[int]]) -> list[list[int]]:
    intervals.sort(key=lambda x: x[0])
    res = []
    for i in range(len(intervals)):
        if len(res) == 0 or res[-1][1] < intervals[i][0]:
            res.append([intervals[i][0], intervals[i][1]])
        else:
            res[-1][1] = max(res[-1][1], intervals[i][1])
    return res`,
      javascript: `function merge(intervals) {
  intervals.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [start, end] of intervals) {
    if (merged.length === 0 || merged[merged.length - 1][1] < start) {
      merged.push([start, end]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], end);
    }
  }
  return merged;
}`,
      typescript: `function merge(intervals: number[][]): number[][] {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged: number[][] = [];
  for (const [start, end] of sorted) {
    if (merged.length === 0 || merged[merged.length - 1][1] < start) {
      merged.push([start, end]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], end);
    }
  }
  return merged;
}`,
      java: `import java.util.*;

class Solution {
    public int[][] merge(int[][] intervals) {
        Arrays.sort(intervals, Comparator.comparingInt(a -> a[0]));
        List<int[]> merged = new ArrayList<>();
        for (int[] interval : intervals) {
            if (merged.isEmpty() || merged.get(merged.size() - 1)[1] < interval[0]) {
                merged.add(new int[] { interval[0], interval[1] });
            } else {
                merged.get(merged.size() - 1)[1] = Math.max(merged.get(merged.size() - 1)[1], interval[1]);
            }
        }
        return merged.toArray(new int[0][]);
    }
}`,
      cpp: `#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>>& intervals) {
        sort(intervals.begin(), intervals.end());
        vector<vector<int>> merged;
        for (const auto& interval : intervals) {
            if (merged.empty() || merged.back()[1] < interval[0]) {
                merged.push_back(interval);
            } else {
                merged.back()[1] = max(merged.back()[1], interval[1]);
            }
        }
        return merged;
    }
};`,
      go: `import "sort"

func merge(intervals [][]int) [][]int {
    sort.Slice(intervals, func(i, j int) bool {
        return intervals[i][0] < intervals[j][0]
    })
    merged := [][]int{}
    for _, iv := range intervals {
        if len(merged) == 0 || merged[len(merged)-1][1] < iv[0] {
            merged = append(merged, []int{iv[0], iv[1]})
        } else if iv[1] > merged[len(merged)-1][1] {
            merged[len(merged)-1][1] = iv[1]
        }
    }
    return merged
}`,
      rust: `impl Solution {
    pub fn merge(mut intervals: Vec<Vec<i32>>) -> Vec<Vec<i32>> {
        intervals.sort_unstable_by_key(|iv| iv[0]);
        let mut merged: Vec<Vec<i32>> = Vec::new();
        for iv in intervals {
            match merged.last_mut() {
                Some(last) if iv[0] <= last[1] => last[1] = last[1].max(iv[1]),
                _ => merged.push(iv),
            }
        }
        merged
    }
}`
    },
    optimalCode: {
      python: `def merge(intervals: list[list[int]]) -> list[list[int]]:
    """Sort by start time, then coalesce overlapping intervals in one linear pass."""
    sorted_intervals = sorted(intervals, key=lambda pair: pair[0])
    merged: list[list[int]] = []

    for start, end in sorted_intervals:
        if not merged or start > merged[-1][1]:
            merged.append([start, end])
        else:
            merged[-1][1] = max(merged[-1][1], end)

    return merged`,
      javascript: `function merge(intervals) {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged = [];

  for (const [start, end] of sorted) {
    if (merged.length === 0 || start > merged[merged.length - 1][1]) {
      merged.push([start, end]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], end);
    }
  }

  return merged;
}`,
      typescript: `function merge(intervals: number[][]): number[][] {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged: number[][] = [];

  for (const [start, end] of sorted) {
    if (merged.length === 0 || start > merged[merged.length - 1][1]) {
      merged.push([start, end]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], end);
    }
  }

  return merged;
}`,
      java: `import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

class Solution {
    public int[][] merge(int[][] intervals) {
        int[][] sorted = intervals.clone();
        Arrays.sort(sorted, Comparator.comparingInt(pair -> pair[0]));

        List<int[]> merged = new ArrayList<>();
        for (int[] interval : sorted) {
            if (merged.isEmpty() || interval[0] > merged.get(merged.size() - 1)[1]) {
                merged.add(new int[] { interval[0], interval[1] });
            } else {
                int[] last = merged.get(merged.size() - 1);
                last[1] = Math.max(last[1], interval[1]);
            }
        }

        return merged.toArray(new int[0][]);
    }
}`,
      cpp: `#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>> intervals) {
        sort(intervals.begin(), intervals.end(), [](const auto& a, const auto& b) {
            return a[0] < b[0];
        });

        vector<vector<int>> merged;
        for (const auto& interval : intervals) {
            if (merged.empty() || interval[0] > merged.back()[1]) {
                merged.push_back(interval);
            } else {
                merged.back()[1] = max(merged.back()[1], interval[1]);
            }
        }

        return merged;
    }
};`,
      go: `import "sort"

func merge(intervals [][]int) [][]int {
    sorted := append([][]int(nil), intervals...)
    sort.Slice(sorted, func(i, j int) bool {
        return sorted[i][0] < sorted[j][0]
    })

    merged := make([][]int, 0, len(sorted))
    for _, iv := range sorted {
        n := len(merged)
        if n == 0 || iv[0] > merged[n-1][1] {
            merged = append(merged, []int{iv[0], iv[1]})
        } else if iv[1] > merged[n-1][1] {
            merged[n-1][1] = iv[1]
        }
    }

    return merged
}`,
      rust: `impl Solution {
    pub fn merge(mut intervals: Vec<Vec<i32>>) -> Vec<Vec<i32>> {
        intervals.sort_unstable_by_key(|iv| iv[0]);
        let mut merged: Vec<Vec<i32>> = Vec::with_capacity(intervals.len());

        for iv in intervals {
            match merged.last_mut() {
                Some(last) if iv[0] <= last[1] => last[1] = last[1].max(iv[1]),
                _ => merged.push(iv),
            }
        }

        merged
    }
}`
    },
    tests: [
      { label: "Overlapping pairs", args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]], fnPython: "merge", fnJs: "merge" },
      { label: "Touching boundaries", args: [[[1, 4], [4, 5]]], expected: [[1, 5]], fnPython: "merge", fnJs: "merge" }
    ]
  }
];
