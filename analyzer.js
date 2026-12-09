/**
 * Multi-Language Real-Time Code & Question Analyzer
 * Scans code as you type to infer Time/Space complexity, detect hidden bottlenecks,
 * decode what a problem is actually asking, identify your current approach,
 * and explain cleaner / faster approaches in any programming language.
 */

(function () {
  const COMPLEXITY_RANK = {
    "O(1)": 1,
    "O(log n)": 2,
    "O(n)": 3,
    "O(n log n)": 4,
    "O(n²)": 5,
    "O(n³)": 6,
    "O(2^n)": 7,
    "O(n!)": 8
  };

  function rankOf(c) {
    if (!c) return 3;
    if (c.includes("2^n")) return 7;
    if (c.includes("n!")) return 8;
    if (c.includes("n³") || c.includes("n^3")) return 6;
    if (c.includes("n²") || c.includes("n^2")) return 5;
    if (c.includes("n log n")) return 4;
    if (c.includes("log n")) return 2;
    if (c.includes("O(1)")) return 1;
    return 3;
  }

  /**
   * Auto-detect programming language from syntax cues.
   */
  function detectLanguage(code, fallback = "python") {
    const src = code.trim();
    if (!src) return fallback;

    const scores = {
      python: 0,
      javascript: 0,
      typescript: 0,
      java: 0,
      cpp: 0,
      go: 0,
      rust: 0
    };

    if (/\bdef\s+\w+\s*\(/.test(src)) scores.python += 4;
    if (/\belif\b|:\s*#\s*|range\(|enumerate\(|lambda\s+\w+:/.test(src)) scores.python += 3;
    if (/list\[|dict\[|->\s*(int|bool|str|list|None)/.test(src)) scores.python += 4;

    if (/\bfunction\s+\w+\s*\(|const\s+\w+\s*=|let\s+\w+\s*=|===|console\.log/.test(src)) scores.javascript += 3;
    if (/\bnew\s+(Map|Set)\s*\(|\.length\b/.test(src)) scores.javascript += 1;

    if (/:\s*(number|string|boolean|Record<|Array<)|interface\s+\w+|type\s+\w+\s*=/.test(src)) scores.typescript += 5;
    if (/\bfunction\s+\w+\s*\([^)]*:\s*\w+/.test(src)) scores.typescript += 4;

    if (/\bpublic\s+(class|int|boolean|void)|System\.out|HashMap<|ArrayList<|new\s+int\[\]/.test(src)) scores.java += 5;

    if (/#include\s*<|std::|vector<|unordered_map<|unordered_set<|\bcout\b|\bnullptr\b/.test(src)) scores.cpp += 5;

    if (/\bfunc\s+\w+\s*\(|:=\s*|make\(map\[|\bfmt\.|\bappend\(/.test(src)) scores.go += 5;

    if (/\bimpl\s+Solution|\bfn\s+\w+\s*\(|let\s+mut\b|Vec<|HashMap::|println!/.test(src)) scores.rust += 5;

    let bestLang = fallback;
    let bestScore = 0;
    for (const [lang, score] of Object.entries(scores)) {
      if (score > bestScore) {
        bestScore = score;
        bestLang = lang;
      }
    }
    return bestScore >= 2 ? bestLang : fallback;
  }

  /**
   * Strip comments & string literals while preserving line numbers.
   */
  function stripCommentsAndStrings(code, lang) {
    const lines = code.split("\n");
    const isPy = lang === "python";
    let inBlockComment = false;

    return lines.map((line) => {
      let out = "";
      let i = 0;
      let inSingle = false;
      let inDouble = false;
      let inBacktick = false;

      while (i < line.length) {
        const ch = line[i];
        const next = line[i + 1] || "";

        if (!isPy && inBlockComment) {
          if (ch === "*" && next === "/") {
            inBlockComment = false;
            i += 2;
            out += "  ";
            continue;
          }
          out += " ";
          i++;
          continue;
        }

        if (!inSingle && !inDouble && !inBacktick) {
          if (isPy && ch === "#") {
            break;
          }
          if (!isPy && ch === "/" && next === "/") {
            break;
          }
          if (!isPy && ch === "/" && next === "*") {
            inBlockComment = true;
            i += 2;
            out += "  ";
            continue;
          }
        }

        if (ch === "\\" && (inSingle || inDouble || inBacktick)) {
          out += "  ";
          i += 2;
          continue;
        }

        if (ch === "'" && !inDouble && !inBacktick) {
          inSingle = !inSingle;
          out += "'";
          i++;
          continue;
        }
        if (ch === '"' && !inSingle && !inBacktick) {
          inDouble = !inDouble;
          out += '"';
          i++;
          continue;
        }
        if (!isPy && ch === "`" && !inSingle && !inDouble) {
          inBacktick = !inBacktick;
          out += "`";
          i++;
          continue;
        }

        out += (inSingle || inDouble || inBacktick) ? " " : ch;
        i++;
      }

      return out;
    });
  }

  /**
   * Parse problem text (custom or built-in) to infer constraints, budget, and underlying pattern.
   */
  function analyzeQuestionText(title, description, constraintsText = "") {
    const fullText = `${title || ""}\n${description || ""}\n${constraintsText || ""}`.toLowerCase();

    // 1. Extract numeric scale constraints like 10^5, 10^4, 1e5, 5000, etc.
    let maxN = null;
    const powMatches = [...fullText.matchAll(/10\s*\^\s*(\d+)/g)];
    for (const m of powMatches) {
      const val = Math.pow(10, parseInt(m[1], 10));
      if (!maxN || val > maxN) maxN = val;
    }
    const sciMatches = [...fullText.matchAll(/1e(\d+)/g)];
    for (const m of sciMatches) {
      const val = Math.pow(10, parseInt(m[1], 10));
      if (!maxN || val > maxN) maxN = val;
    }
    if (!maxN) {
      const numMatches = [...fullText.matchAll(/<=\s*([\d,]+)/g)];
      for (const m of numMatches) {
        const val = parseInt(m[1].replace(/,/g, ""), 10);
        if (!isNaN(val) && (!maxN || val > maxN)) maxN = val;
      }
    }

    let budgetRule = "Aim for O(n) or O(n log n) unless constraints explicitly allow quadratic.";
    let maxAllowedComplexity = "O(n log n)";
    if (maxN !== null) {
      if (maxN <= 20) {
        maxAllowedComplexity = "O(2^n)";
        budgetRule = `n <= ${maxN}: Backtracking / exponential O(2^n) or DP bitmask fits comfortably.`;
      } else if (maxN <= 200) {
        maxAllowedComplexity = "O(n³)";
        budgetRule = `n <= ${maxN}: Up to O(n³) passes, though O(n) or O(n²) is cleaner.`;
      } else if (maxN <= 2500) {
        maxAllowedComplexity = "O(n²)";
        budgetRule = `n <= ${maxN}: O(n²) may pass, while O(n log n) or O(n) is ideal.`;
      } else if (maxN <= 20000) {
        maxAllowedComplexity = "O(n log n)";
        budgetRule = `n <= ${maxN.toLocaleString()}: O(n²) can hit ~10^8 ops (risky/TLE). Target O(n log n) or O(n).`;
      } else if (maxN <= 1000000) {
        maxAllowedComplexity = "O(n log n)";
        budgetRule = `n <= ${maxN.toLocaleString()}: O(n²) will TLE! Must use O(n) or O(n log n).`;
      } else {
        maxAllowedComplexity = "O(log n)";
        budgetRule = `n <= ${maxN.toLocaleString()}: Too large even for O(n)! Look for O(log n) or O(1) math/binary search.`;
      }
    }
    if (fullText.includes("o(log n)")) {
      maxAllowedComplexity = "O(log n)";
      budgetRule = "Problem explicitly demands O(log n) runtime (binary search / divide-and-conquer).";
    } else if (fullText.includes("o(1) space") || fullText.includes("constant extra space") || fullText.includes("in-place")) {
      budgetRule += " Also requires O(1) auxiliary space.";
    }

    // 2. Pattern detection from problem phrasing
    const patterns = [
      {
        id: "binary-search",
        name: "Binary Search",
        keywords: ["sorted", "rotated", "o(log n)", "binary search", "peak element", "search insert", "minimum capacity", "koko"],
        asks: "Repeatedly cut a monotonic search space in half instead of scanning one item at a time.",
        strategy: "Define `left` and `right` bounds and verify what condition lets you discard half the range at `mid`."
      },
      {
        id: "sliding-window",
        name: "Sliding Window",
        keywords: ["contiguous", "subarray", "substring", "without repeating", "longest substring", "window", "at most k", "minimum size subarray"],
        asks: "Maintain a contiguous range [left..right] that grows until invalid, then shrinks only as needed.",
        strategy: "Expand `right` one step per iteration and advance `left` monotonically—never restart from scratch."
      },
      {
        id: "two-pointers",
        name: "Two Pointers",
        keywords: ["two lines", "container", "most water", "palindrome", "3sum", "sorted array", "remove duplicates", "trap", "rain water"],
        asks: "Use two indices moving toward or alongside each other to eliminate dominated pairs.",
        strategy: "Place pointers at boundaries (or slow/fast) and prove which pointer cannot be part of a better solution."
      },
      {
        id: "hash-map",
        name: "Hash Map / Set Lookup",
        keywords: ["two sum", "add up to", "complement", "target", "duplicate", "anagram", "frequency", "group", "distinct", "indices of the two"],
        asks: "Trade O(n) lookup memory to turn repeated searches into O(1) dictionary/set queries.",
        strategy: "Ask at each element: 'What past value or count do I need to remember so I never scan backwards?'"
      },
      {
        id: "stack",
        name: "Stack / Monotonic Stack",
        keywords: ["parentheses", "brackets", "valid", "nested", "next greater", "daily temperatures", "histogram", "polish notation", "decode string"],
        asks: "Track unresolved recent elements in Last-In First-Out (LIFO) order.",
        strategy: "Push unresolved items onto a stack and pop as soon as a matching closer or greater element arrives."
      },
      {
        id: "dp",
        name: "Dynamic Programming",
        keywords: ["maximum amount", "minimum cost", "ways to", "climb", "rob", "adjacent", "subsequence", "coin change", "knapsack", "longest increasing"],
        asks: "Break a decision sequence into overlapping subproblems where each state depends only on smaller states.",
        strategy: "Write the recurrence relation first, then replace recursion with memoization or O(1)/O(n) bottom-up iteration."
      },
      {
        id: "intervals",
        name: "Sort + Interval Sweep",
        keywords: ["interval", "overlapping", "merge", "meeting rooms", "non-overlapping", "insert interval"],
        asks: "Sort intervals by start (or end) so overlaps become adjacent and easy to merge greedily.",
        strategy: "Sort first in O(n log n), then compare each interval only against the last active interval."
      },
      {
        id: "graph-tree",
        name: "BFS / DFS Graph or Tree Traversal",
        keywords: ["tree", "binary tree", "root", "depth", "level order", "graph", "islands", "connected", "shortest path", "prerequisites", "course"],
        asks: "Explore states/nodes systematically without revisiting already-explored vertices.",
        strategy: "Use DFS (recursion/stack) for paths & structure, or BFS (queue) for shortest unweighted steps / level-by-level traversal."
      }
    ];

    let bestPattern = patterns[3]; // default Hash Map / general linear pass
    let bestHits = 0;
    for (const p of patterns) {
      let hits = 0;
      for (const kw of p.keywords) {
        if (fullText.includes(kw)) hits += kw.includes(" ") ? 2 : 1;
      }
      if (hits > bestHits) {
        bestHits = hits;
        bestPattern = p;
      }
    }

    return {
      maxN,
      maxAllowedComplexity,
      budgetRule,
      inferredPattern: bestHits > 0 ? bestPattern : {
        id: "general",
        name: "Single-Pass State / Pattern Reduction",
        asks: "Identify what minimal summary of earlier elements lets you compute the answer for the current element in O(1) or O(log n).",
        strategy: "Eliminate nested re-scanning by storing seen values (Hash Map), maintaining bounds (Two Pointers / Window), or sorting first."
      }
    };
  }

  /**
   * Perform structural & complexity analysis on user code in any language.
   */
  function analyzeCode(code, selectedLang, problem = null, customQuestion = null) {
    const lang = detectLanguage(code, selectedLang);
    const cleanedLines = stripCommentsAndStrings(code, lang);
    const rawLines = code.split("\n");
    const nonEmptyCount = cleanedLines.filter((l) => l.trim().length > 0).length;

    if (nonEmptyCount === 0) {
      return {
        empty: true,
        lang,
        timeComplexity: "—",
        spaceComplexity: "—",
        approachLabel: "Waiting for code...",
        findings: [],
        cleanHints: []
      };
    }

    const isPython = lang === "python";

    // Loop & nesting extraction
    const loops = [];
    const hiddenQuadraticOps = [];
    const cleanHints = [];
    let maxLoopNesting = 0;
    let maxControlNesting = 0;
    let hasBinarySearchPattern = false;
    let hasTwoPointerPattern = false;
    let hasSlidingWindowPattern = false;
    let hasSort = false;
    let hasHeap = false;
    let hasHashStructure = false;
    let hasStack = false;
    let has2DTable = false;
    let has1DAlloc = false;
    let sortInsideLoop = false;

    const loopRegex = isPython
      ? /^\s*(for\s+.+:\s*|while\s+.+:\s*)$/
      : /\b(for\s*\(|for\s+\w|while\s*\(|while\s+[^{]+\{|\.forEach\s*\(|\.map\s*\(|\.filter\s*\()/;

    const logLoopCueRegex = /(\*=\s*2|\/=\s*2|>>=\s*1|<<=\s*1|\bmid\b|\bleft\s*\+\s*\(\s*right\s*-\s*left\s*\))|(\/\/\s*2|>>\s*1)/;

    // Track nesting depth using indentation for Python or braces for C-like languages
    const indentStack = []; // Python: array of { indent, isLoop }
    const braceStack = [];  // Brace langs: array of { isLoop, isControl }
    let pendingLoopBrace = false;
    let pendingControlBrace = false;

    const fullCleaned = cleanedLines.join("\n");

    // Global feature scans
    if (/(\.sort\s*\(|sorted\s*\(|Arrays\.sort|Collections\.sort|std::sort|sort\.Slice|sort_unstable)/.test(fullCleaned)) {
      hasSort = true;
    }
    if (/(heapq|PriorityQueue|priority_queue|BinaryHeap|container\/heap)/.test(fullCleaned)) {
      hasHeap = true;
    }
    if (/(\bdict\b|\bset\s*\(|new\s+Map\b|new\s+Set\b|HashMap|HashSet|unordered_map|unordered_set|make\s*\(\s*map|\{\s*\}|\{\s*['"]?\w+['"]?\s*:)/.test(fullCleaned)) {
      hasHashStructure = true;
    }
    if (/(\bstack\b|\bst\b|ArrayDeque|Deque<|\bStack<|\.pop\s*\(\s*\))/.test(fullCleaned)) {
      hasStack = true;
    }

    // Check Two Pointers / Binary Search / Sliding Window cues
    if (/\bmid\b/.test(fullCleaned) && /(left|low|lo|l)\s*<=?\s*(right|high|hi|r)/.test(fullCleaned)) {
      hasBinarySearchPattern = true;
    }
    if (/(left|l)\s*<\s*(right|r)/.test(fullCleaned) && /(left|l)\s*(\+\+|\+=\s*1)/.test(fullCleaned) && /(right|r)\s*(--|-=\s*1)/.test(fullCleaned)) {
      hasTwoPointerPattern = true;
    }
    if (/(right|end)\b/.test(fullCleaned) && /(left|start)\b/.test(fullCleaned) && /(last_seen|lastSeen|window|freq|count|seen)/.test(fullCleaned)) {
      hasSlidingWindowPattern = true;
    }

    // 2D / 1D Allocation cues
    if (/(\[\s*\[|for\s+_\s+in\s+range[^\n]*for\s+_\s+in|vector<\s*vector|new\s+\w+\s*\[[^\]]+\]\s*\[[^\]]+\]|Array\.from\([^)]*Array)/.test(fullCleaned)) {
      has2DTable = true;
    } else if (/(\[\s*0\s*\]\s*\*|\bnew\s+Array|\bmake\s*\(\s*\[\]|vec!\s*\[|\bmerged\b|\bresult\b|\bres\b|\bdp\b\s*=|\bseen\b)/.test(fullCleaned)) {
      has1DAlloc = true;
    }

    // Line-by-line structural scan
    for (let idx = 0; idx < cleanedLines.length; idx++) {
      const line = cleanedLines[idx];
      const trimmed = line.trim();
      const lineNo = idx + 1;
      if (!trimmed) continue;

      if (isPython) {
        const indent = line.match(/^(\s*)/)[1].length;
        while (indentStack.length > 0 && indent <= indentStack[indentStack.length - 1].indent) {
          indentStack.pop();
        }
        const activeLoopDepth = indentStack.filter((x) => x.isLoop).length;
        const activeControlDepth = indentStack.filter((x) => x.isControl).length;

        const isLoopLine = /^\s*(for\s+.+:|while\s+.+:)/.test(line);
        const isControlLine = isLoopLine || /^\s*(if\s+|elif\s+|else\s*:)/.test(line);

        if (isLoopLine) {
          const isLog = logLoopCueRegex.test(trimmed) || (
            trimmed.startsWith("while") && idx + 4 < cleanedLines.length &&
            logLoopCueRegex.test(cleanedLines.slice(idx, idx + 12).join("\n"))
          );
          loops.push({ line: lineNo, header: trimmed, depth: activeLoopDepth + 1, isLog });
          if (activeLoopDepth + 1 > maxLoopNesting) maxLoopNesting = activeLoopDepth + 1;
          indentStack.push({ indent, isLoop: true, isControl: true });
        } else if (isControlLine) {
          if (activeControlDepth + 1 > maxControlNesting) maxControlNesting = activeControlDepth + 1;
          indentStack.push({ indent, isLoop: false, isControl: true });
        }

        // Hidden O(n) operations inside a Python loop
        if (activeLoopDepth >= 1) {
          if (/\.replace\s*\(/.test(trimmed) && loops.some((l) => l.header.startsWith("while"))) {
            hiddenQuadraticOps.push({ line: lineNo, detail: "`str.replace()` inside a `while` loop copies the entire string each pass -> O(n²)." });
          }
          if (/\.pop\s*\(\s*0\s*\)|\.insert\s*\(\s*0\s*,/.test(trimmed)) {
            hiddenQuadraticOps.push({ line: lineNo, detail: "`.pop(0)` / `.insert(0, ...)` shifts all list elements -> O(n) per iteration (use `collections.deque`)." });
          }
          if (/\b\w+\s+in\s+(nums|arr|height|prices|res|merged|result)\b/.test(trimmed)) {
            hiddenQuadraticOps.push({ line: lineNo, detail: "Linear membership check `x in list` inside a loop is O(n) per iteration -> O(n²) total (use a `set` or `dict`)." });
          }
          if (/\.sort\s*\(|sorted\s*\(/.test(trimmed)) {
            sortInsideLoop = true;
          }
          if (/\b\w+\s*\+=\s*(ch|char|s\[)/.test(trimmed)) {
            cleanHints.push({ line: lineNo, severity: "perf", text: "Repeated string concatenation `+=` inside a loop can be quadratic in some runtimes; collect into a list and `''.join(...)`." });
          }
        }
      } else {
        // Brace-based languages
        const openBraces = (line.match(/\{/g) || []).length;
        const closeBraces = (line.match(/\}/g) || []).length;

        const isLoopHeader = /\b(for|while)\s*(\(|\w)/.test(trimmed) || /\.(forEach|map|filter)\s*\(/.test(trimmed);
        const isControlHeader = isLoopHeader || /\b(if|else\s+if|else|switch)\b/.test(trimmed);

        const activeLoopDepth = braceStack.filter((x) => x.isLoop).length;
        const activeControlDepth = braceStack.filter((x) => x.isControl).length;

        if (isLoopHeader) {
          const isLog = logLoopCueRegex.test(trimmed) || (
            /\bwhile\b/.test(trimmed) && logLoopCueRegex.test(cleanedLines.slice(idx, idx + 14).join("\n"))
          );
          loops.push({ line: lineNo, header: trimmed, depth: activeLoopDepth + 1, isLog });
          if (activeLoopDepth + 1 > maxLoopNesting) maxLoopNesting = activeLoopDepth + 1;
        }
        if (isControlHeader && activeControlDepth + 1 > maxControlNesting) {
          maxControlNesting = activeControlDepth + 1;
        }

        if (activeLoopDepth >= 1) {
          if (/\.(includes|indexOf|contains)\s*\(/.test(trimmed) && !/(seen|set|Set|map|Map|dict|lastSeen|expected)/.test(trimmed)) {
            hiddenQuadraticOps.push({ line: lineNo, detail: "Linear search (`.includes()` / `.indexOf()` / `.contains()`) inside a loop causes hidden O(n²) runtime." });
          }
          if (/\.replace\s*\(/.test(trimmed) && loops.some((l) => /\bwhile\b/.test(l.header))) {
            hiddenQuadraticOps.push({ line: lineNo, detail: "`.replace()` inside a `while` loop allocates and scans strings repeatedly -> O(n²)." });
          }
          if (/\.shift\s*\(\s*\)|\.unshift\s*\(/.test(trimmed)) {
            hiddenQuadraticOps.push({ line: lineNo, detail: "`.shift()` / `.unshift()` inside a loop re-indexes the array -> O(n) per step." });
          }
          if (/(\.sort\s*\(|Arrays\.sort|std::sort|sort\.Slice)/.test(trimmed)) {
            sortInsideLoop = true;
          }
        }

        // Update brace stack
        if (openBraces > 0) {
          for (let b = 0; b < openBraces; b++) {
            braceStack.push({
              isLoop: b === 0 ? (isLoopHeader || pendingLoopBrace) : false,
              isControl: b === 0 ? (isControlHeader || pendingControlBrace) : false
            });
          }
          pendingLoopBrace = false;
          pendingControlBrace = false;
        } else if (isLoopHeader || isControlHeader) {
          // Single-line statement or next-line brace
          if (!trimmed.endsWith(";")) {
            pendingLoopBrace = isLoopHeader;
            pendingControlBrace = isControlHeader;
          }
        }

        for (let b = 0; b < closeBraces; b++) {
          braceStack.pop();
        }
      }
    }

    // Recursion & Memoization Detection
    let recursiveSelfCalls = 0;
    let recursionFnName = null;
    const hasMemo = /(@lru_cache|@cache|\bmemo\b|\bcache\b)/.test(fullCleaned);

    const fnDefs = [];
    if (isPython) {
      for (const m of fullCleaned.matchAll(/\bdef\s+([a-zA-Z_]\w*)\s*\(/g)) fnDefs.push(m[1]);
    } else if (lang === "go") {
      for (const m of fullCleaned.matchAll(/\bfunc\s+([a-zA-Z_]\w*)\s*\(/g)) fnDefs.push(m[1]);
      for (const m of fullCleaned.matchAll(/\b([a-zA-Z_]\w*)\s*=\s*func\s*\(/g)) fnDefs.push(m[1]);
    } else if (lang === "rust") {
      for (const m of fullCleaned.matchAll(/\bfn\s+([a-zA-Z_]\w*)\s*\(/g)) fnDefs.push(m[1]);
    } else {
      for (const m of fullCleaned.matchAll(/\bfunction\s+([a-zA-Z_]\w*)\s*\(/g)) fnDefs.push(m[1]);
      for (const m of fullCleaned.matchAll(/\b([a-zA-Z_]\w*)\s*\([^)]*\)\s*\{/g)) {
        if (!["if", "for", "while", "switch", "catch"].includes(m[1])) fnDefs.push(m[1]);
      }
    }

    for (const fnName of fnDefs) {
      const callMatches = [...fullCleaned.matchAll(new RegExp(`\\b${fnName}\\s*\\(`, "g"))];
      // Total occurrences minus definition itself (approx 1) and maybe 1 wrapper call
      // Better: find calls inside indented/braced body after definition
      const defIdx = fullCleaned.indexOf(fnName);
      if (defIdx !== -1) {
        const afterDef = fullCleaned.slice(defIdx + fnName.length);
        // Count calls up to a reasonable scope; if >= 2 self-calls (like solve(i+1) + solve(i+2)), mark branching
        const selfMatches = [...afterDef.matchAll(new RegExp(`\\b${fnName}\\s*\\(`, "g"))];
        // Exclude wrapper call at bottom if any (heuristic: if inner helper `solve`/`dfs`/`helper` or multiple calls)
        if (selfMatches.length >= 2) {
          // Check if two calls appear on same or adjacent lines (classic branching recursion)
          const sameLineBranch = cleanedLines.some((l) => (l.match(new RegExp(`\\b${fnName}\\s*\\(`, "g")) || []).length >= 2);
          if (sameLineBranch || selfMatches.length >= 3) {
            recursiveSelfCalls = Math.max(recursiveSelfCalls, 2);
            recursionFnName = fnName;
          } else if (selfMatches.length === 2 && (fnName === "solve" || fnName === "dfs" || fnName === "helper")) {
            recursiveSelfCalls = Math.max(recursiveSelfCalls, 1);
            recursionFnName = fnName;
          }
        }
      }
    }

    // Sliding window correction: `for right ...` + `while ...` moving `left += 1` is amortized O(n), not O(n^2)
    let effectiveLoopNesting = maxLoopNesting;
    let slidingWindowAmortized = false;
    if (maxLoopNesting === 2 && loops.length >= 2) {
      const hasOuterFor = loops.some((l) => l.depth === 1 && /\bfor\b/.test(l.header));
      const hasInnerWhileShrinkingLeft = loops.some((l) => l.depth === 2 && /\bwhile\b/.test(l.header)) &&
        /\b(left|start|l)\s*(\+=|\+\+)/.test(fullCleaned) &&
        !/\b(left|start|l)\s*=\s*(right|i|j)\b/.test(fullCleaned);
      if (hasOuterFor && hasInnerWhileShrinkingLeft) {
        effectiveLoopNesting = 1;
        slidingWindowAmortized = true;
        hasSlidingWindowPattern = true;
      }
    }

    // Determine Time Complexity
    let timeComplexity = "O(1)";
    const complexityReasons = [];

    if (recursiveSelfCalls >= 2 && !hasMemo) {
      timeComplexity = "O(2^n)";
      complexityReasons.push(`Branching recursion in \`${recursionFnName}()\` makes ${recursiveSelfCalls}+ recursive calls per frame without memoization.`);
    } else if (recursiveSelfCalls >= 2 && hasMemo) {
      timeComplexity = "O(n)";
      complexityReasons.push(`Memoized recursion in \`${recursionFnName}()\` caches overlapping subproblems.`);
    } else if (sortInsideLoop) {
      timeComplexity = "O(n² log n)";
      complexityReasons.push("Sorting inside a loop multiplies O(n log n) by the outer loop.");
    } else if (effectiveLoopNesting >= 3) {
      timeComplexity = "O(n³)";
      complexityReasons.push(`${effectiveLoopNesting} nested loops detected (lines ${loops.map((l) => l.line).join(", ")}).`);
    } else if (effectiveLoopNesting === 2) {
      timeComplexity = "O(n²)";
      const outer = loops.find((l) => l.depth === 1);
      const inner = loops.find((l) => l.depth === 2);
      complexityReasons.push(`Nested loops: outer loop (line ${outer?.line}) × inner loop (line ${inner?.line}) inspect pairs quadratically.`);
    } else if (hiddenQuadraticOps.length > 0 && effectiveLoopNesting >= 1) {
      timeComplexity = "O(n²)";
      complexityReasons.push(hiddenQuadraticOps[0].detail);
    } else if (hasSort) {
      timeComplexity = "O(n log n)";
      complexityReasons.push("Dominated by comparison sorting (`sort` / `sorted`), followed by linear processing.");
    } else if (effectiveLoopNesting === 1) {
      const onlyLoop = loops[0];
      if (onlyLoop && onlyLoop.isLog && (hasBinarySearchPattern || !hasHashStructure)) {
        timeComplexity = "O(log n)";
        complexityReasons.push(`Single loop at line ${onlyLoop.line} halves the search space each iteration.`);
      } else if (slidingWindowAmortized) {
        timeComplexity = "O(n)";
        complexityReasons.push("Outer loop advances `right` and inner `while` advances `left` monotonically -> each element processed at most twice (amortized O(n)).");
      } else if (hasHeap) {
        timeComplexity = "O(n log n)";
        complexityReasons.push("Heap push/pop operations inside a linear loop take O(log n) per element.");
      } else {
        timeComplexity = "O(n)";
        complexityReasons.push(`Single linear pass (line ${onlyLoop?.line || 1}) with O(1) per-step work.`);
      }
    } else if (recursiveSelfCalls === 1) {
      timeComplexity = hasBinarySearchPattern ? "O(log n)" : "O(n)";
      complexityReasons.push(`Single-branch recursion in \`${recursionFnName}()\`.`);
    } else {
      timeComplexity = "O(1)";
      complexityReasons.push("No loops or recursion detected; constant number of operations.");
    }

    // Determine Space Complexity
    let spaceComplexity = "O(1)";
    const spaceReasons = [];
    if (has2DTable) {
      spaceComplexity = "O(n²)";
      spaceReasons.push("Allocates a 2D table / matrix.");
    } else if (hasHashStructure || hasStack || has1DAlloc || recursiveSelfCalls >= 1) {
      spaceComplexity = "O(n)";
      if (hasHashStructure) spaceReasons.push("Uses a Hash Map / Set that can grow up to O(n) entries.");
      else if (hasStack) spaceReasons.push("Uses an auxiliary Stack / Deque up to size n.");
      else if (recursiveSelfCalls >= 1) spaceReasons.push("Recursion call stack grows up to depth O(n).");
      else spaceReasons.push("Allocates an output/auxiliary array proportional to n.");
    } else {
      spaceComplexity = "O(1)";
      spaceReasons.push("Uses only fixed scalar variables regardless of input size.");
    }

    // Clean Code & Readability Checks
    if (maxControlNesting >= 4) {
      cleanHints.push({ severity: "style", text: `Deep nesting detected (${maxControlNesting} levels). Consider early \`return\` / \`continue\` guard clauses to flatten control flow.` });
    }
    if (/if\s*\(?[^:\n]+\)?[:\s]*\n\s*return\s+(True|true)\s*\n\s*else[:\s]*\n\s*return\s+(False|false)/.test(fullCleaned)) {
      cleanHints.push({ severity: "style", text: "Verbose `if cond: return True else: return False` can be simplified directly to `return cond`." });
    }
    if (isPython && /for\s+i\s+in\s+range\s*\(\s*len\s*\(\s*(\w+)\s*\)\s*\)/.test(fullCleaned)) {
      const m = fullCleaned.match(/for\s+i\s+in\s+range\s*\(\s*len\s*\(\s*(\w+)\s*\)\s*\)/);
      if (m && fullCleaned.includes(`${m[1]}[i]`)) {
        cleanHints.push({ severity: "idiom", text: `Python idiom: instead of \`for i in range(len(${m[1]}))\`, prefer \`for i, val in enumerate(${m[1]}):\` (or \`for val in ${m[1]}:\` if index isn't needed).` });
      }
    }
    if ((fullCleaned.match(/\bif\b|\belif\b|\belse if\b/g) || []).length >= 4 && /\(\s*['"]|\[\s*['"]|\{\s*['"]/.test(code) === false && /=='\)'|=="\)"|=== '\)'/.test(code)) {
      cleanHints.push({ severity: "idiom", text: "Repeated character/case branches can be replaced with a small lookup dictionary/map for cleaner, extensible logic." });
    }
    if (hiddenQuadraticOps.length > 0) {
      for (const h of hiddenQuadraticOps) {
        cleanHints.push({ line: h.line, severity: "perf", text: h.detail });
      }
    }

    // Identify User's Current Approach
    let detectedApproach = {
      id: "linear-pass",
      name: "Linear Scan",
      rating: "good",
      summary: "Single-pass traversal."
    };

    if (timeComplexity === "O(2^n)") {
      detectedApproach = {
        id: "branching-recursion",
        name: "Unmemoized Branching Recursion",
        rating: "critical",
        summary: "Recomputes overlapping subproblems exponentially."
      };
    } else if (timeComplexity === "O(n³)" || timeComplexity === "O(n²)") {
      detectedApproach = {
        id: "nested-brute-force",
        name: hiddenQuadraticOps.length > 0 ? "Hidden Quadratic Loop" : "Brute Force Nested Loops",
        rating: "suboptimal",
        summary: hiddenQuadraticOps.length > 0
          ? "Looks like one loop, but an inner search/copy operation makes it quadratic."
          : "Checks pairwise combinations repeatedly with nested loops."
      };
    } else if (hasBinarySearchPattern && timeComplexity === "O(log n)") {
      detectedApproach = {
        id: "binary-search",
        name: "Binary Search",
        rating: "optimal",
        summary: "Divides the search interval in half on every iteration."
      };
    } else if (hasSlidingWindowPattern) {
      detectedApproach = {
        id: "sliding-window",
        name: "Sliding Window",
        rating: "optimal",
        summary: "Maintains a dynamic valid window without re-scanning."
      };
    } else if (hasTwoPointerPattern) {
      detectedApproach = {
        id: "two-pointers",
        name: "Two Pointers",
        rating: "optimal",
        summary: "Converges from both ends in a single linear pass."
      };
    } else if (hasSort) {
      detectedApproach = {
        id: "sort-and-scan",
        name: "Sort + Linear Sweep",
        rating: "good",
        summary: "Sorts input in O(n log n) to expose order/adjacency."
      };
    } else if (hasStack) {
      detectedApproach = {
        id: "stack",
        name: "Stack-Based Single Pass",
        rating: "optimal",
        summary: "Tracks recent unmatched state in LIFO order."
      };
    } else if (hasHashStructure) {
      detectedApproach = {
        id: "hash-map",
        name: "Hash Map / Set Lookup",
        rating: "optimal",
        summary: "Trades O(n) memory for O(1) average lookup."
      };
    } else if (timeComplexity === "O(n)" && spaceComplexity === "O(1)") {
      detectedApproach = {
        id: "greedy-linear",
        name: "Single-Pass O(1)-Space Scan",
        rating: "good",
        summary: "Processes elements in one linear pass using constant memory."
      };
    }

    // Question context & verdict against problem
    const qInfo = problem
      ? {
          title: problem.title,
          maxAllowedComplexity: problem.targetComplexity.time,
          budgetRule: problem.targetComplexity.budget,
          whatItActuallyAsks: problem.whatItActuallyAsks,
          targetTime: problem.targetComplexity.time,
          targetSpace: problem.targetComplexity.space
        }
      : (() => {
          const parsed = analyzeQuestionText(
            customQuestion?.title || "",
            customQuestion?.statement || "",
            customQuestion?.constraints || ""
          );
          return {
            title: customQuestion?.title || "Custom Problem / Freeform Code",
            maxAllowedComplexity: parsed.maxAllowedComplexity,
            budgetRule: parsed.budgetRule,
            whatItActuallyAsks: {
              coreQuestion: parsed.inferredPattern.asks,
              mentalModel: `Primary Pattern Signal: ${parsed.inferredPattern.name}`,
              whyNaiveFails: parsed.budgetRule,
              keyInsight: parsed.inferredPattern.strategy
            },
            targetTime: parsed.maxAllowedComplexity,
            targetSpace: "O(n) or O(1)",
            inferredPattern: parsed.inferredPattern
          };
        })();

    const userRank = rankOf(timeComplexity);
    const targetRank = rankOf(qInfo.targetTime);
    let budgetStatus = "optimal";
    let budgetMessage = `Meets target complexity (${qInfo.targetTime}).`;

    if (userRank > targetRank) {
      budgetStatus = userRank >= 7 ? "tle-critical" : "suboptimal";
      budgetMessage = `Your ${timeComplexity} solution is slower than the target ${qInfo.targetTime}. ${qInfo.budgetRule}`;
    } else if (problem && problem.id === "house-robber" && spaceComplexity !== "O(1)" && timeComplexity === "O(n)") {
      budgetStatus = "improvable";
      budgetMessage = `Time is O(n), and you can compress space from ${spaceComplexity} down to O(1) with two rolling variables!`;
    } else if (problem && problem.id === "binary-search-rotated" && userRank > 2) {
      budgetStatus = "suboptimal";
      budgetMessage = `Linear scan is ${timeComplexity}, but this question explicitly requires O(log n).`;
    } else if (cleanHints.length > 0 && budgetStatus === "optimal") {
      budgetStatus = "cleanable";
      budgetMessage = `Optimal Big-O (${timeComplexity}), with ${cleanHints.length} clean-code refinement suggestion(s).`;
    }

    // Generate Better Approach Guidance + Better Code
    const recommendation = buildRecommendation({
      code,
      lang,
      problem,
      qInfo,
      timeComplexity,
      spaceComplexity,
      detectedApproach,
      budgetStatus,
      hiddenQuadraticOps,
      cleanHints,
      recursionFnName
    });

    return {
      empty: false,
      lang,
      lineCount: rawLines.length,
      nonEmptyCount,
      timeComplexity,
      spaceComplexity,
      complexityReasons,
      spaceReasons,
      loops,
      detectedApproach,
      qInfo,
      budgetStatus,
      budgetMessage,
      cleanHints,
      hiddenQuadraticOps,
      recommendation
    };
  }

  /**
   * Build actionable "How to get a better approach" & "Better Code" in the user's language.
   */
  function buildRecommendation(ctx) {
    const { lang, problem, qInfo, timeComplexity, spaceComplexity, detectedApproach, budgetStatus, cleanHints, recursionFnName } = ctx;

    // 1. Curated problem: we have exact idiomatic optimal code in every language!
    if (problem && problem.optimalCode) {
      const betterCode = problem.optimalCode[lang] || problem.optimalCode.python;
      const optimalApproach = problem.approaches[problem.approaches.length - 1];
      const alreadyOptimal = budgetStatus === "optimal" || budgetStatus === "cleanable";

      const steps = alreadyOptimal
        ? [
            `Great job! Your current approach (${detectedApproach.name}) already achieves ${timeComplexity} time.`,
            ...(cleanHints.length > 0
              ? ["Compare your code with the reference solution below to apply clean-code idioms (guard clauses, naming, built-in helpers)."]
              : ["Your complexity and structure match the optimal pattern. Review edge cases and clean-code checklist below."])
          ]
        : [
            `Why your ${timeComplexity} approach is slow: ${problem.whatItActuallyAsks.whyNaiveFails}`,
            `Key mental shift: ${problem.whatItActuallyAsks.keyInsight}`,
            `Upgrade path: Move from "${detectedApproach.name}" (${timeComplexity}) to "${optimalApproach.name}" (${optimalApproach.time}, ${optimalApproach.space} space).`
          ];

      return {
        alreadyOptimal,
        betterApproachName: optimalApproach.name,
        betterTime: optimalApproach.time,
        betterSpace: optimalApproach.space,
        howToImproveSteps: steps,
        betterCode,
        cleanChecklist: problem.cleanCodePrinciples || []
      };
    }

    // 2. Custom Question / Freeform Code: synthesize pattern-specific upgrade & cleaner code blueprint
    const pattern = qInfo.inferredPattern || { id: "general", name: "Optimal Pattern" };
    let betterApproachName = pattern.name;
    let betterTime = qInfo.targetTime || "O(n)";
    let betterSpace = "O(n)";
    const howToImproveSteps = [];
    let betterCode = "";

    if (timeComplexity === "O(2^n)") {
      betterApproachName = "Memoized DP -> Bottom-Up Rolling Iteration";
      betterTime = "O(n)";
      betterSpace = "O(1) or O(n)";
      howToImproveSteps.push(
        `Your recursive function \`${recursionFnName || "solve"}()\` branches without caching, recalculating identical states exponentially.`,
        "Step 1 (Quickest win): Cache results by state parameters (`@lru_cache` in Python, `Map` in JS/Java/TS, or array `memo` in C++/Go/Rust) to drop time to O(n).",
        "Step 2 (Cleanest optimal): Convert the recurrence into an iterative loop keeping only the last 1–2 states if transitions are local."
      );
      betterCode = getPatternSnippet("dp-memo", lang, recursionFnName);
    } else if (timeComplexity === "O(n²)" || timeComplexity === "O(n³)") {
      if (pattern.id === "sliding-window") {
        betterApproachName = "Sliding Window (Monotonic Two Pointers)";
        betterTime = "O(n)";
        betterSpace = "O(k)";
        howToImproveSteps.push(
          "Your nested loop restarts the inner scan from every `i`, repeating work inside overlapping subarrays/substrings.",
          "Instead, keep ONE `left` pointer and advance `right` once through the input. When the window becomes invalid, advance `left` until valid again.",
          "Because `left` and `right` each move at most n steps total, total work drops from O(n²) to O(n)."
        );
        betterCode = getPatternSnippet("sliding-window", lang);
      } else if (pattern.id === "two-pointers") {
        betterApproachName = "Converging Two Pointers";
        betterTime = "O(n)";
        betterSpace = "O(1)";
        howToImproveSteps.push(
          "Instead of testing every pair `(i, j)` in O(n²), sort (if unsorted) or start pointers at `left = 0` and `right = n - 1`.",
          "Move whichever pointer is currently the bottleneck—you safely skip all pairs dominated by that boundary."
        );
        betterCode = getPatternSnippet("two-pointers", lang);
      } else {
        betterApproachName = "Hash Map / Set Lookup (Eliminate Inner Scan)";
        betterTime = "O(n)";
        betterSpace = "O(n)";
        howToImproveSteps.push(
          "An inner loop (or linear search like `in list` / `.includes()`) spends O(n) per element just to check if a partner/item exists.",
          "Pre-compute or incrementally store seen items in a Hash Map / Hash Set so each lookup becomes O(1) average time."
        );
        betterCode = getPatternSnippet("hash-map", lang);
      }
    } else if (pattern.id === "binary-search" && rankOf(timeComplexity) > 2) {
      betterApproachName = "Binary Search";
      betterTime = "O(log n)";
      betterSpace = "O(1)";
      howToImproveSteps.push(
        `Your current ${timeComplexity} pass inspects elements sequentially, ignoring sorted/monotonic structure.`,
        "Compute `mid = left + (right - left) // 2` and discard half the search space each iteration."
      );
      betterCode = getPatternSnippet("binary-search", lang);
    } else {
      betterApproachName = `${detectedApproach.name} (Clean Refactor)`;
      betterTime = timeComplexity;
      betterSpace = spaceComplexity;
      howToImproveSteps.push(
        `Your ${timeComplexity} time complexity is already in a strong range (${qInfo.budgetRule}).`,
        cleanHints.length > 0
          ? "Apply the readability & idiom improvements below to make your code production-clean and bug-resistant."
          : "Keep functions small, use early returns to reduce nesting, and name variables after their domain role."
      );
      betterCode = getCleanRefactorSnippet(ctx.code, lang);
    }

    return {
      alreadyOptimal: rankOf(timeComplexity) <= rankOf(betterTime) && timeComplexity !== "O(2^n)",
      betterApproachName,
      betterTime,
      betterSpace,
      howToImproveSteps,
      betterCode,
      cleanChecklist: [
        "Prefer guard clauses / early returns over deeply nested `if/else` blocks.",
        "Use hash sets/maps for repeated membership tests instead of scanning arrays/lists.",
        "Give state variables domain names (`left`, `seen`, `best_profit`) rather than opaque single letters.",
        "Avoid mutating input collections unexpectedly unless the problem specifies in-place modification."
      ]
    };
  }

  function getPatternSnippet(patternId, lang, fnName = "solve") {
    const snippets = {
      "hash-map": {
        python: `def solve_linear(nums: list[int], target: int):
    """Replace O(n^2) inner scan with O(1) hash map memory."""
    seen: dict[int, int] = {}
    for idx, value in enumerate(nums):
        needed = target - value
        if needed in seen:
            return [seen[needed], idx]
        seen[value] = idx
    return []`,
        javascript: `function solveLinear(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const needed = target - nums[i];
    if (seen.has(needed)) return [seen.get(needed), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
        typescript: `function solveLinear(nums: number[], target: number): number[] {
  const seen = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const needed = target - nums[i];
    const match = seen.get(needed);
    if (match !== undefined) return [match, i];
    seen.set(nums[i], i);
  }
  return [];
}`,
        java: `Map<Integer, Integer> seen = new HashMap<>();
for (int i = 0; i < nums.length; i++) {
    int needed = target - nums[i];
    if (seen.containsKey(needed)) return new int[] { seen.get(needed), i };
    seen.put(nums[i], i);
}`,
        cpp: `unordered_map<int, int> seen;
for (int i = 0; i < static_cast<int>(nums.size()); i++) {
    int needed = target - nums[i];
    if (auto it = seen.find(needed); it != seen.end()) {
        return {it->second, i};
    }
    seen[nums[i]] = i;
}`,
        go: `seen := make(map[int]int, len(nums))
for i, val := range nums {
    if j, ok := seen[target-val]; ok {
        return []int{j, i}
    }
    seen[val] = i
}`,
        rust: `let mut seen = HashMap::with_capacity(nums.len());
for (i, &val) in nums.iter().enumerate() {
    if let Some(&j) = seen.get(&(target - val)) {
        return vec![j as i32, i as i32];
    }
    seen.insert(val, i);
}`
      },
      "sliding-window": {
        python: `def sliding_window(seq) -> int:
    """Amortized O(n): right expands once, left only moves forward."""
    window = {}
    left = 0
    best = 0

    for right, item in enumerate(seq):
        window[item] = window.get(item, 0) + 1
        while not is_valid(window):  # Shrink only while invalid
            left_item = seq[left]
            window[left_item] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best`,
        javascript: `function slidingWindow(seq) {
  const window = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < seq.length; right++) {
    const item = seq[right];
    window.set(item, (window.get(item) || 0) + 1);
    while (!isValid(window)) {
      const leftItem = seq[left++];
      window.set(leftItem, window.get(leftItem) - 1);
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`
      },
      "two-pointers": {
        python: `def two_pointers(nums: list[int]) -> int:
    left, right = 0, len(nums) - 1
    best = 0
    while left < right:
        # Evaluate current pair (left, right), then discard the limiting side
        if nums[left] < nums[right]:
            left += 1
        else:
            right -= 1
    return best`,
        javascript: `function twoPointers(nums) {
  let left = 0, right = nums.length - 1, best = 0;
  while (left < right) {
    if (nums[left] < nums[right]) left++;
    else right--;
  }
  return best;
}`
      },
      "binary-search": {
        python: `def binary_search(nums: list[int], target: int) -> int:
    left, right = 0, len(nums) - 1
    while left <= right:
        mid = left + (right - left) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`,
        javascript: `function binarySearch(nums, target) {
  let left = 0, right = nums.length - 1;
  while (left <= right) {
    const mid = left + ((right - left) >> 1);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`
      },
      "dp-memo": {
        python: `from functools import lru_cache

# Step 1: Add @lru_cache to eliminate O(2^n) recomputation -> O(n)
@lru_cache(maxsize=None)
def ${fnName || "solve"}(i: int) -> int:
    ...

# Step 2 (Even cleaner O(1) space): Convert to iterative rolling state
prev_two, prev_one = 0, 0
for val in nums:
    prev_two, prev_one = prev_one, max(prev_one, prev_two + val)`,
        javascript: `// Memoize overlapping recursive calls in O(n) time:
const memo = new Map();
function ${fnName || "solve"}(i) {
  if (memo.has(i)) return memo.get(i);
  const ans = /* recurrence */;
  memo.set(i, ans);
  return ans;
}`
      }
    };

    const group = snippets[patternId] || snippets["hash-map"];
    return group[lang] || group.python || Object.values(group)[0];
  }

  function getCleanRefactorSnippet(code, lang) {
    const commentPrefix = lang === "python" ? "#" : "//";
    return `${commentPrefix} Your asymptotic complexity is already solid!\n${commentPrefix} Key clean-code checklist:\n${commentPrefix} 1. Prefer early returns to flatten nested if/else branches.\n${commentPrefix} 2. Replace O(n) list scans inside loops with a Set/Map.\n${commentPrefix} 3. Keep helper names and state variables descriptive.\n\n${code.trim()}`;
  }

  /**
   * Optional AI Deep Mentor call (Gemini or OpenAI-compatible) if user configures an API key.
   */
  async function fetchAIMentorAnalysis({ code, lang, questionTitle, questionBody, constraints, config }) {
    if (!config || !config.apiKey) {
      throw new Error("No API key configured.");
    }

    const prompt = `You are a senior algorithms mentor and clean-code reviewer.
Analyze the user's ${lang} code for the following coding question.

Question: ${questionTitle}
Statement: ${questionBody}
Constraints: ${constraints}

User Code (${lang}):
\`\`\`${lang}
${code}
\`\`\`

Return strict JSON with keys:
- timeComplexity (string, e.g. "O(n^2)")
- spaceComplexity (string, e.g. "O(1)")
- whatQuestionAsks (string: 2-3 clear sentences explaining the core mental model & hidden insight)
- currentApproachCritique (string: why current code is fast/slow or messy)
- betterApproach (string: step-by-step intuition to reach the optimal approach)
- betterCode (string: clean, idiomatic optimal code in ${lang})
- cleanCodeTips (array of 2-4 concise strings)`;

    if (config.provider === "gemini") {
      const model = config.model || "gemini-2.5-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        })
      });
      if (!res.ok) throw new Error(`Gemini API error (${res.status})`);
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      return JSON.parse(text);
    }

    // OpenAI-compatible endpoint
    const endpoint = config.endpoint || "https://api.openai.com/v1/chat/completions";
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`
      },
      body: JSON.stringify({
        model: config.model || "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "Respond only with valid JSON matching the requested schema." },
          { role: "user", content: prompt }
        ]
      })
    });
    if (!res.ok) throw new Error(`AI API error (${res.status})`);
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || "{}";
    return JSON.parse(content);
  }

  window.CodeAnalyzer = {
    detectLanguage,
    analyzeCode,
    analyzeQuestionText,
    fetchAIMentorAnalysis
  };
})();
