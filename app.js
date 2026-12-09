/**
 * CodeLens Frontend Controller
 * Connects the multi-language code editor, live debounced complexity/approach analyzer,
 * test runner, custom question decoder, and WebSocket multi-display sync.
 */

(function () {
  const STORAGE_KEYS = {
    themePref: "codelens_theme_pref",
    glassMode: "codelens_glass_mode",
    glassAlpha: "codelens_glass_alpha",
    aiConfig: "codelens_ai_config",
    wsRelay: "codelens_ws_relay",
    draftPrefix: "codelens_draft_"
  };

  const state = {
    problemId: window.PROBLEMS[0].id,
    customMode: false,
    customQuestion: {
      title: "Subarray Sum Equals K",
      statement:
        "Given an array of integers nums and an integer k, return the total number of contiguous subarrays whose sum equals to k.",
      constraints: "1 <= nums.length <= 2 * 10^4\n-1000 <= nums[i] <= 1000"
    },
    lang: "python",
    autoDetect: true,
    code: "",
    layout: "three-pane",
    showCompare: false,
    lastAnalysis: null,
    clientId: Math.random().toString(36).slice(2, 10),
    roomId: new URLSearchParams(window.location.search).get("room") || "default",
    wsMode: "connecting",
    lastSyncStamp: 0
  };

  // DOM References
  const el = {
    problemSelect: document.getElementById("problemSelect"),
    customModeBtn: document.getElementById("customModeBtn"),
    langSelect: document.getElementById("langSelect"),
    autoDetectToggle: document.getElementById("autoDetectToggle"),
    scanStatus: document.getElementById("scanStatus"),
    scanStatusText: document.getElementById("scanStatusText"),
    workspace: document.getElementById("workspace"),
    layoutBtns: document.querySelectorAll(".layout-btn"),
    mobileTabs: document.querySelectorAll(".mobile-tab"),
    panes: {
      question: document.getElementById("questionPane"),
      editor: document.getElementById("editorPane"),
      analysis: document.getElementById("analysisPane")
    },

    // Question Pane
    curatedQuestionView: document.getElementById("curatedQuestionView"),
    customQuestionView: document.getElementById("customQuestionView"),
    problemDifficulty: document.getElementById("problemDifficulty"),
    problemCategory: document.getElementById("problemCategory"),
    problemTitle: document.getElementById("problemTitle"),
    problemTags: document.getElementById("problemTags"),
    problemStatement: document.getElementById("problemStatement"),
    problemExamples: document.getElementById("problemExamples"),
    problemConstraints: document.getElementById("problemConstraints"),
    problemBudgetHint: document.getElementById("problemBudgetHint"),
    questionDecoderBox: document.getElementById("questionDecoderBox"),
    decoderCore: document.getElementById("decoderCore"),
    decoderMental: document.getElementById("decoderMental"),
    revealAskBtn: document.getElementById("revealAskBtn"),

    customTitleInput: document.getElementById("customTitleInput"),
    customStatementInput: document.getElementById("customStatementInput"),
    customConstraintsInput: document.getElementById("customConstraintsInput"),
    customDecodedSummary: document.getElementById("customDecodedSummary"),
    customDecodedBudget: document.getElementById("customDecodedBudget"),

    // Editor Pane
    activeLangBadge: document.getElementById("activeLangBadge"),
    detectedLangHint: document.getElementById("detectedLangHint"),
    codeEditor: document.getElementById("codeEditor"),
    highlightLayer: document.getElementById("highlightLayer"),
    highlightCode: document.getElementById("highlightCode"),
    lineNumbers: document.getElementById("lineNumbers"),
    pasteScanBtn: document.getElementById("pasteScanBtn"),
    analyzeNowBtn: document.getElementById("analyzeNowBtn"),
    resetCodeBtn: document.getElementById("resetCodeBtn"),
    runCodeBtn: document.getElementById("runCodeBtn"),
    runnerDrawer: document.getElementById("runnerDrawer"),
    toggleRunnerBtn: document.getElementById("toggleRunnerBtn"),
    runnerSummary: document.getElementById("runnerSummary"),
    testResultsList: document.getElementById("testResultsList"),

    // Analysis Pane
    codeVibePill: document.getElementById("codeVibePill"),
    timeComplexityVal: document.getElementById("timeComplexityVal"),
    spaceComplexityVal: document.getElementById("spaceComplexityVal"),
    targetComplexityVal: document.getElementById("targetComplexityVal"),
    budgetVerdictBanner: document.getElementById("budgetVerdictBanner"),
    detectedApproachBadge: document.getElementById("detectedApproachBadge"),
    complexityScaleBar: document.getElementById("complexityScaleBar"),
    complexityReasonsList: document.getElementById("complexityReasonsList"),
    whatAskingSummary: document.getElementById("whatAskingSummary"),
    betterApproachSteps: document.getElementById("betterApproachSteps"),
    betterCodeHeading: document.getElementById("betterCodeHeading"),
    betterCodeContainer: document.getElementById("betterCodeContainer"),
    betterCodeBlock: document.getElementById("betterCodeBlock"),
    compareContainer: document.getElementById("compareContainer"),
    compareYoursBlock: document.getElementById("compareYoursBlock"),
    compareOptimalBlock: document.getElementById("compareOptimalBlock"),
    toggleCompareBtn: document.getElementById("toggleCompareBtn"),
    copyBetterBtn: document.getElementById("copyBetterBtn"),
    applyBetterBtn: document.getElementById("applyBetterBtn"),
    cleanHintsList: document.getElementById("cleanHintsList"),
    aiDeepAnalyzeBtn: document.getElementById("aiDeepAnalyzeBtn"),
    aiMentorCard: document.getElementById("aiMentorCard"),
    aiMentorStatus: document.getElementById("aiMentorStatus"),
    aiMentorContent: document.getElementById("aiMentorContent"),

    // Modals & Header Tools
    introOverlay: document.getElementById("introOverlay"),
    skipIntroBtn: document.getElementById("skipIntroBtn"),
    brandReplayBtn: document.getElementById("brandReplayBtn"),
    themeOpts: document.querySelectorAll(".theme-opt"),
    glassModeBtn: document.getElementById("glassModeBtn"),
    glassOpacitySlider: document.getElementById("glassOpacitySlider"),
    floatMentorBtn: document.getElementById("floatMentorBtn"),
    multiDisplayBtn: document.getElementById("multiDisplayBtn"),
    wsStatusBadge: document.getElementById("wsStatusBadge"),
    wsModalStatus: document.getElementById("wsModalStatus"),
    roomInput: document.getElementById("roomInput"),
    applyRoomBtn: document.getElementById("applyRoomBtn"),
    newRoomBtn: document.getElementById("newRoomBtn"),
    wsRelayInput: document.getElementById("wsRelayInput"),
    saveWsRelayBtn: document.getElementById("saveWsRelayBtn"),
    multiDisplayModal: document.getElementById("multiDisplayModal"),
    openEditorWindowBtn: document.getElementById("openEditorWindowBtn"),
    openPracticeWindowBtn: document.getElementById("openPracticeWindowBtn"),
    lanUrlInput: document.getElementById("lanUrlInput"),
    copyLanUrlBtn: document.getElementById("copyLanUrlBtn"),
    lanNote: document.getElementById("lanNote"),
    settingsBtn: document.getElementById("settingsBtn"),
    settingsModal: document.getElementById("settingsModal"),
    aiProviderSelect: document.getElementById("aiProviderSelect"),
    aiModelInput: document.getElementById("aiModelInput"),
    aiKeyInput: document.getElementById("aiKeyInput"),
    aiEndpointInput: document.getElementById("aiEndpointInput"),
    saveAiSettingsBtn: document.getElementById("saveAiSettingsBtn"),
    clearAiSettingsBtn: document.getElementById("clearAiSettingsBtn")
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatInlineBackticks(str) {
    return escapeHtml(str).replace(/`([^`]+)`/g, "<code>$1</code>");
  }

  /**
   * Single-pass syntax highlighter that preserves HTML safety across all languages.
   */
  function highlightSyntax(code, lang) {
    const keywords = new Set([
      "def", "return", "if", "elif", "else", "for", "while", "in", "not", "and", "or", "break", "continue", "class",
      "import", "from", "as", "pass", "lambda", "True", "False", "None", "function", "const", "let", "var", "new",
      "true", "false", "null", "undefined", "public", "private", "static", "final", "void", "using", "namespace",
      "func", "range", "make", "impl", "pub", "fn", "mut", "match", "use", "struct", "interface", "type", "switch", "case"
    ]);
    const types = new Set([
      "int", "str", "bool", "list", "dict", "set", "float", "number", "string", "boolean", "Map", "Set", "Array",
      "Record", "Integer", "Character", "String", "HashMap", "HashSet", "ArrayList", "Deque", "ArrayDeque", "vector",
      "unordered_map", "unordered_set", "Vec", "i32", "usize", "isize", "Some", "None", "Solution", "Math", "Arrays"
    ]);

    const tokenRegex =
      lang === "python"
        ? /(#.*$|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*(?=\s*\()|\b[A-Za-z_]\w*\b)/gm
        : /(\/\/.*$|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*(?=\s*\()|\b[A-Za-z_]\w*\b)/gm;

    let result = "";
    let lastIndex = 0;
    let match;

    while ((match = tokenRegex.exec(code)) !== null) {
      if (match.index > lastIndex) {
        result += escapeHtml(code.slice(lastIndex, match.index));
      }
      const token = match[0];
      const escaped = escapeHtml(token);

      if (token.startsWith("#") || token.startsWith("//") || token.startsWith("/*")) {
        result += `<span class="tok-cmt">${escaped}</span>`;
      } else if (token.startsWith('"') || token.startsWith("'") || token.startsWith("`")) {
        result += `<span class="tok-str">${escaped}</span>`;
      } else if (/^\d/.test(token)) {
        result += `<span class="tok-num">${escaped}</span>`;
      } else if (keywords.has(token)) {
        result += `<span class="tok-kw">${escaped}</span>`;
      } else if (types.has(token)) {
        result += `<span class="tok-type">${escaped}</span>`;
      } else {
        // Check if followed by '(' in original code for function highlight
        const nextChar = code[match.index + token.length];
        if (nextChar === "(") {
          result += `<span class="tok-fn">${escaped}</span>`;
        } else {
          result += escaped;
        }
      }

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < code.length) {
      result += escapeHtml(code.slice(lastIndex));
    }

    // Trailing newline alignment fix for overlay <pre>
    if (code.endsWith("\n")) {
      result += " ";
    }
    return result;
  }

  function getCurrentProblem() {
    if (state.customMode) return null;
    return window.PROBLEMS.find((p) => p.id === state.problemId) || window.PROBLEMS[0];
  }

  function getLangMeta(langId) {
    return window.SUPPORTED_LANGUAGES.find((l) => l.id === langId) || window.SUPPORTED_LANGUAGES[0];
  }

  function draftKey(problemId, lang) {
    return `${STORAGE_KEYS.draftPrefix}${problemId}_${lang}`;
  }

  function loadCodeForCurrentSelection(forceStarter = false) {
    const problem = getCurrentProblem();
    const key = draftKey(state.customMode ? "custom" : problem.id, state.lang);
    const saved = !forceStarter ? localStorage.getItem(key) : null;

    if (saved !== null) {
      state.code = saved;
    } else if (problem && problem.starterCode[state.lang]) {
      state.code = problem.starterCode[state.lang];
    } else {
      state.code = getDefaultCustomTemplate(state.lang);
    }

    el.codeEditor.value = state.code;
    renderEditorVisuals();
  }

  function getDefaultCustomTemplate(lang) {
    const templates = {
      python: `def solve(nums: list[int], k: int) -> int:\n    # Write your approach here — CodeLens scans live as you type!\n    count = 0\n    for i in range(len(nums)):\n        total = 0\n        for j in range(i, len(nums)):\n            total += nums[j]\n            if total == k:\n                count += 1\n    return count`,
      javascript: `function solve(nums, k) {\n  let count = 0;\n  for (let i = 0; i < nums.length; i++) {\n    let sum = 0;\n    for (let j = i; j < nums.length; j++) {\n      sum += nums[j];\n      if (sum === k) count++;\n    }\n  }\n  return count;\n}`,
      typescript: `function solve(nums: number[], k: number): number {\n  return 0;\n}`,
      java: `class Solution {\n    public int solve(int[] nums, int k) {\n        return 0;\n    }\n}`,
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    int solve(vector<int>& nums, int k) {\n        return 0;\n    }\n};`,
      go: `func solve(nums []int, k int) int {\n    return 0\n}`,
      rust: `impl Solution {\n    pub fn solve(nums: Vec<i32>, k: i32) -> i32 {\n        0\n    }\n}`
    };
    return templates[lang] || templates.python;
  }

  function renderQuestionPane() {
    const problem = getCurrentProblem();
    if (state.customMode) {
      el.curatedQuestionView.classList.add("hidden");
      el.customQuestionView.classList.remove("hidden");
      el.customModeBtn.classList.add("btn-primary");
      el.customModeBtn.classList.remove("btn-ghost");
      el.problemDifficulty.textContent = "Custom";
      el.problemDifficulty.className = "badge badge-neutral";
      el.problemCategory.textContent = "Any Question";

      el.customTitleInput.value = state.customQuestion.title;
      el.customStatementInput.value = state.customQuestion.statement;
      el.customConstraintsInput.value = state.customQuestion.constraints;

      const parsed = window.CodeAnalyzer.analyzeQuestionText(
        state.customQuestion.title,
        state.customQuestion.statement,
        state.customQuestion.constraints
      );
      el.customDecodedSummary.textContent = `${parsed.inferredPattern.name}: ${parsed.inferredPattern.asks}`;
      el.customDecodedBudget.textContent = parsed.budgetRule;
      return;
    }

    el.curatedQuestionView.classList.remove("hidden");
    el.customQuestionView.classList.add("hidden");
    el.customModeBtn.classList.remove("btn-primary");
    el.customModeBtn.classList.add("btn-ghost");

    const diffClass =
      problem.difficulty === "Easy"
        ? "badge-easy"
        : problem.difficulty === "Medium"
          ? "badge-medium"
          : "badge-hard";
    el.problemDifficulty.textContent = problem.difficulty;
    el.problemDifficulty.className = `badge ${diffClass}`;
    el.problemCategory.textContent = problem.category;
    el.problemTitle.textContent = problem.title;

    el.problemTags.innerHTML = problem.tags
      .map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`)
      .join("");

    el.problemStatement.innerHTML = problem.statement;

    el.problemExamples.innerHTML = problem.examples
      .map(
        (ex, i) => `
        <div class="example-card">
          <div class="ex-row"><strong>Example ${i + 1}:</strong></div>
          <div class="ex-row">Input: <code>${escapeHtml(ex.input)}</code></div>
          <div class="ex-row">Output: <code>${escapeHtml(ex.output)}</code></div>
          ${ex.explanation ? `<div class="muted-text">${escapeHtml(ex.explanation)}</div>` : ""}
        </div>`
      )
      .join("");

    el.problemConstraints.innerHTML = problem.constraints
      .map((c) => `<li>${escapeHtml(c)}</li>`)
      .join("");

    el.problemBudgetHint.textContent = `Target Budget: ${problem.targetComplexity.time} time, ${problem.targetComplexity.space} space — ${problem.targetComplexity.budget}`;

    el.decoderCore.textContent = problem.whatItActuallyAsks.coreQuestion;
    el.decoderMental.textContent = `Mental Model: ${problem.whatItActuallyAsks.mentalModel}`;
  }

  function renderEditorVisuals() {
    const code = el.codeEditor.value;
    const lineCount = Math.max(1, code.split("\n").length);
    let nums = "";
    for (let i = 1; i <= lineCount; i++) {
      nums += i + (i < lineCount ? "\n" : "");
    }
    el.lineNumbers.textContent = nums;

    const effectiveLang = state.autoDetect
      ? window.CodeAnalyzer.detectLanguage(code, state.lang)
      : state.lang;

    el.highlightCode.innerHTML = highlightSyntax(code, effectiveLang);
    el.activeLangBadge.textContent = getLangMeta(state.lang).name;

    if (state.autoDetect && effectiveLang !== state.lang && code.trim().length > 12) {
      el.detectedLangHint.textContent = `Auto-detected: ${getLangMeta(effectiveLang).name}`;
    } else {
      el.detectedLangHint.textContent = "";
    }
  }

  function renderComplexityScale(userTime, targetTime) {
    const tiers = ["O(1)", "O(log n)", "O(n)", "O(n log n)", "O(n²)", "O(2^n)"];
    const normalize = (t) => {
      if (!t) return "";
      if (t.includes("2^n") || t.includes("n!")) return "O(2^n)";
      if (t.includes("n²") || t.includes("n³") || t.includes("n^2")) return "O(n²)";
      if (t.includes("n log n")) return "O(n log n)";
      if (t.includes("log n")) return "O(log n)";
      if (t.includes("O(1)")) return "O(1)";
      return "O(n)";
    };

    const userNorm = normalize(userTime);
    const targetNorm = normalize(targetTime);

    el.complexityScaleBar.innerHTML = tiers
      .map((tier) => {
        const classes = ["scale-step"];
        if (tier === targetNorm) classes.push("active-optimal");
        if (tier === userNorm && userNorm !== targetNorm) classes.push("active-user");
        const title =
          tier === userNorm && tier === targetNorm
            ? "Your code & target optimal"
            : tier === userNorm
              ? "Your current code"
              : tier === targetNorm
                ? "Target optimal"
                : tier;
        return `<div class="${classes.join(" ")}" title="${title}">${tier}</div>`;
      })
      .join("");
  }

  function runLiveAnalysis() {
    const startMs = performance.now();
    const problem = getCurrentProblem();
    const code = el.codeEditor.value;

    const result = window.CodeAnalyzer.analyzeCode(
      code,
      state.lang,
      problem,
      state.customMode ? state.customQuestion : null
    );
    state.lastAnalysis = result;

    const elapsed = Math.max(1, Math.round(performance.now() - startMs));
    el.scanStatus.classList.remove("status-scanning");
    el.scanStatusText.textContent = `Analyzed • ${elapsed}ms`;

    if (result.empty) {
      el.timeComplexityVal.textContent = "—";
      el.spaceComplexityVal.textContent = "—";
      el.targetComplexityVal.textContent = problem ? problem.targetComplexity.time : "O(n)";
      if (el.codeVibePill) {
        el.codeVibePill.textContent = "Waiting";
        el.codeVibePill.className = "vibe-pill";
      }
      el.budgetVerdictBanner.className = "verdict-banner verdict-neutral";
      el.budgetVerdictBanner.textContent = "Start typing code in any language to analyze complexity & better approaches.";
      el.complexityReasonsList.innerHTML = "";
      el.betterApproachSteps.innerHTML = "";
      el.cleanHintsList.innerHTML = "";
      el.betterCodeBlock.textContent = "";
      return;
    }

    el.timeComplexityVal.textContent = result.timeComplexity;
    el.spaceComplexityVal.textContent = result.spaceComplexity;
    el.targetComplexityVal.textContent = result.qInfo.targetTime;

    // Verdict banner & Vibe pill
    let bannerClass = "verdict-optimal";
    let vibeText = result.cleanHints.length === 0 ? "🚀 Main Character Code" : "⚡ Locked In";
    let vibeClass = "vibe-pill vibe-fire";

    if (result.budgetStatus === "tle-critical") {
      bannerClass = "verdict-critical";
      vibeText = "💀 Exponential Trap";
      vibeClass = "vibe-pill vibe-danger";
    } else if (result.budgetStatus === "suboptimal") {
      bannerClass = "verdict-suboptimal";
      vibeText = result.timeComplexity.includes("n²") ? "🐢 Brute Force Era" : "⚡ Can Level Up";
      vibeClass = "vibe-pill vibe-warn";
    } else if (result.budgetStatus === "improvable") {
      bannerClass = "verdict-suboptimal";
      vibeText = "✨ Trim Space to O(1)";
      vibeClass = "vibe-pill vibe-warn";
    } else if (result.budgetStatus === "cleanable") {
      vibeText = "🧹 Optimal • Polish Style";
    }

    if (el.codeVibePill) {
      el.codeVibePill.textContent = vibeText;
      el.codeVibePill.className = vibeClass;
    }
    el.budgetVerdictBanner.className = `verdict-banner ${bannerClass}`;
    el.budgetVerdictBanner.textContent = result.budgetMessage;

    // Approach badge
    const appRatingClass =
      result.detectedApproach.rating === "optimal" || result.detectedApproach.rating === "good"
        ? "badge-optimal"
        : result.detectedApproach.rating === "critical"
          ? "badge-danger"
          : "badge-warn";
    el.detectedApproachBadge.textContent = result.detectedApproach.name;
    el.detectedApproachBadge.className = `badge ${appRatingClass}`;

    renderComplexityScale(result.timeComplexity, result.qInfo.targetTime);

    // Complexity Reasons
    const allReasons = [...result.complexityReasons, ...result.spaceReasons.map((s) => `Space: ${s}`)];
    el.complexityReasonsList.innerHTML = allReasons
      .map((r) => `<li>${formatInlineBackticks(r)}</li>`)
      .join("");

    // What Question Asks + Better Approach Steps
    const asks = result.qInfo.whatItActuallyAsks;
    el.whatAskingSummary.innerHTML = `<strong>Core Ask:</strong> ${escapeHtml(asks.coreQuestion)}<br><span class="muted-text"><strong>Key Insight:</strong> ${formatInlineBackticks(asks.keyInsight)}</span>`;

    const rec = result.recommendation;
    el.betterApproachSteps.innerHTML = rec.howToImproveSteps
      .map((step) => `<li>${formatInlineBackticks(step)}</li>`)
      .join("");

    el.betterCodeHeading.textContent = `✨ Better Code: ${rec.betterApproachName} (${rec.betterTime}, ${rec.betterSpace})`;
    el.betterCodeBlock.innerHTML = highlightSyntax(rec.betterCode, result.lang);
    el.compareYoursBlock.innerHTML = highlightSyntax(code, result.lang);
    el.compareOptimalBlock.innerHTML = highlightSyntax(rec.betterCode, result.lang);

    // Clean Code Checklist
    const cleanItems = [
      ...result.cleanHints.map((h) => `${h.line ? `Line ${h.line}: ` : ""}${h.text}`),
      ...rec.cleanChecklist
    ];
    el.cleanHintsList.innerHTML = cleanItems
      .map((item) => `<li>${formatInlineBackticks(item)}</li>`)
      .join("");
  }

  // Debounced live scan on typing
  let analyzeTimer = null;
  let syncPushTimer = null;

  function scheduleLiveScan() {
    el.scanStatus.classList.add("status-scanning");
    el.scanStatusText.textContent = "Scanning code...";
    clearTimeout(analyzeTimer);
    analyzeTimer = setTimeout(() => {
      runLiveAnalysis();
    }, 240);
  }

  // =========================================================================
  // Test Runner (JavaScript in-browser + Python via local server /api/run-python)
  // =========================================================================
  async function runTests() {
    el.runnerDrawer.classList.remove("collapsed");
    const problem = getCurrentProblem();
    const code = el.codeEditor.value;

    if (!problem || !problem.tests || problem.tests.length === 0) {
      el.runnerSummary.textContent = "Custom Question Mode";
      el.testResultsList.innerHTML = `<p class="muted-text">No preset tests for custom questions — live complexity &amp; approach analysis is active on the right!</p>`;
      return;
    }

    const activeLang = state.autoDetect
      ? window.CodeAnalyzer.detectLanguage(code, state.lang)
      : state.lang;

    if (activeLang === "javascript") {
      runJsTests(code, problem.tests);
    } else if (activeLang === "python") {
      await runPythonTests(code, problem.tests);
    } else {
      el.runnerSummary.textContent = `${getLangMeta(activeLang).name} static analysis mode`;
      el.testResultsList.innerHTML = `<p class="muted-text">In-browser execution runs JavaScript and Python (via <code>server.py</code>). Your ${getLangMeta(activeLang).name} code is still analyzed live for Big-O complexity, cleaner idioms, and optimal code!</p>`;
    }
  }

  function runJsTests(code, tests) {
    const results = [];
    const start = performance.now();

    for (const tc of tests) {
      try {
        const fn = new Function(`${code}\nreturn ${tc.fnJs};`)();
        const clonedArgs = JSON.parse(JSON.stringify(tc.args));
        const actual = fn(...clonedArgs);
        const pass = JSON.stringify(actual) === JSON.stringify(tc.expected);
        results.push({ label: tc.label, pass, expected: tc.expected, actual });
      } catch (err) {
        results.push({ label: tc.label, pass: false, expected: tc.expected, error: err.message });
      }
    }

    const elapsed = Math.max(1, Math.round(performance.now() - start));
    renderTestResults(results, `JS ran in ${elapsed}ms`);
  }

  async function runPythonTests(code, tests) {
    el.runnerSummary.textContent = "Running Python tests...";
    try {
      const res = await fetch("/api/run-python", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, tests })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      renderTestResults(data.results || [], `Python ran in ${data.elapsedMs || 0}ms`);
    } catch (err) {
      el.runnerSummary.textContent = "Local Python server not detected";
      el.testResultsList.innerHTML = `<p class="muted-text">To execute Python tests live, run <code>python3 server.py</code> in the project folder and open <code>http://localhost:8000</code>. Static analysis still works offline!</p>`;
    }
  }

  function resetRunnerPanel() {
    el.runnerSummary.textContent = "Ready (JS runs in browser; Python runs via local server)";
    el.testResultsList.innerHTML = `<p class="muted-text">Click <strong>▶ Run Tests</strong> to execute against sample cases.</p>`;
  }

  function renderTestResults(results, summary) {
    const passed = results.filter((r) => r.pass).length;
    el.runnerSummary.textContent = `${passed}/${results.length} passed • ${summary}`;
    el.testResultsList.innerHTML = results
      .map((r) => {
        const badge = r.pass ? "PASS" : "FAIL";
        const detail = r.error
          ? `Error: ${escapeHtml(r.error)}`
          : `expected ${escapeHtml(JSON.stringify(r.expected))}, got ${escapeHtml(JSON.stringify(r.actual))}`;
        return `
          <div class="test-case-row ${r.pass ? "pass" : "fail"}">
            <span><strong>[${badge}]</strong> ${escapeHtml(r.label)}</span>
            <span>${detail}</span>
          </div>`;
      })
      .join("");
  }

  // =========================================================================
  // Multi-Display Sync (WebSocket /ws + BroadcastChannel + /api/sync fallback)
  // =========================================================================
  const syncChannel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("codelens-sync") : null;
  let wsSocket = null;
  let wsFallbackActive = false;
  let wsReconnectTimer = null;
  let wsFailedAttempts = 0;

  function setWsUiState(mode, label) {
    state.wsMode = mode;
    if (el.wsStatusBadge) {
      el.wsStatusBadge.className = "ws-dot " + (mode === "ws" ? "ws-live" : "ws-fallback");
      el.wsStatusBadge.title = label;
    }
    if (el.wsModalStatus) {
      el.wsModalStatus.textContent = label;
      el.wsModalStatus.className = "badge " + (mode === "ws" ? "badge-optimal" : "badge-neutral");
    }
  }

  function getWebSocketEndpoint() {
    const customRelay = (localStorage.getItem(STORAGE_KEYS.wsRelay) || "").trim();
    if (customRelay) {
      const sep = customRelay.includes("?") ? "&" : "?";
      return `${customRelay}${sep}room=${encodeURIComponent(state.roomId)}`;
    }
    if (!window.location.protocol.startsWith("http")) return null;
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${proto}//${window.location.host}/ws?room=${encodeURIComponent(state.roomId)}`;
  }

  function connectWebSocket() {
    clearTimeout(wsReconnectTimer);
    if (wsSocket) {
      try { wsSocket.close(); } catch {}
      wsSocket = null;
    }
    wsFailedAttempts = 0;
    wsFallbackActive = false;

    const url = getWebSocketEndpoint();
    if (!url || typeof WebSocket === "undefined") {
      wsFallbackActive = true;
      setWsUiState("broadcast", "BroadcastChannel (Offline)");
      return;
    }

    setWsUiState("connecting", `Connecting WebSocket (${state.roomId})...`);
    try {
      const sock = new WebSocket(url);
      wsSocket = sock;

      sock.onopen = () => {
        wsFailedAttempts = 0;
        wsFallbackActive = false;
        setWsUiState("ws", `WebSocket Live • Room: ${state.roomId}`);
        // Request latest room snapshot or announce presence
        sock.send(JSON.stringify({ type: "join", room: state.roomId, sender: state.clientId }));
      };

      sock.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data);
          if (data && data.stamp) {
            applyIncomingSync(data);
          }
        } catch {}
      };

      sock.onerror = () => {
        // Handled in onclose
      };

      sock.onclose = () => {
        if (wsSocket !== sock) return;
        wsSocket = null;
        wsFailedAttempts += 1;
        wsFallbackActive = true;
        setWsUiState("fallback", `Broadcast + HTTP Room Sync (${state.roomId})`);
        // On serverless hosts (e.g. Vercel without external ws relay), stop aggressive retries after 2 misses
        if (wsFailedAttempts <= 2) {
          wsReconnectTimer = setTimeout(connectWebSocket, 3000 * wsFailedAttempts);
        }
      };
    } catch {
      wsFallbackActive = true;
      setWsUiState("fallback", `Broadcast + HTTP Room Sync (${state.roomId})`);
    }
  }

  function buildSyncPayload() {
    return {
      type: "sync",
      room: state.roomId,
      sender: state.clientId,
      stamp: Date.now(),
      problemId: state.problemId,
      customMode: state.customMode,
      customQuestion: state.customQuestion,
      lang: state.lang,
      code: state.code
    };
  }

  function broadcastState() {
    const payload = buildSyncPayload();
    state.lastSyncStamp = payload.stamp;

    if (syncChannel) {
      syncChannel.postMessage(payload);
    }

    if (wsSocket && wsSocket.readyState === WebSocket.OPEN) {
      wsSocket.send(JSON.stringify(payload));
      return;
    }

    clearTimeout(syncPushTimer);
    syncPushTimer = setTimeout(() => {
      if (window.location.protocol.startsWith("http")) {
        fetch(`/api/sync?room=${encodeURIComponent(state.roomId)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }).catch(() => {});
      }
    }, 300);
  }

  function applyIncomingSync(payload) {
    if (!payload || payload.sender === state.clientId) return;
    if (payload.room && payload.room !== state.roomId) return;
    if (payload.stamp <= state.lastSyncStamp) return;
    state.lastSyncStamp = payload.stamp;

    const changedProblem =
      payload.problemId !== state.problemId ||
      payload.customMode !== state.customMode ||
      payload.lang !== state.lang;

    state.problemId = payload.problemId;
    state.customMode = Boolean(payload.customMode);
    if (payload.customQuestion) state.customQuestion = payload.customQuestion;
    state.lang = payload.lang;
    state.code = payload.code ?? state.code;

    el.problemSelect.value = state.problemId;
    el.langSelect.value = state.lang;
    el.codeEditor.value = state.code;

    if (changedProblem) renderQuestionPane();
    renderEditorVisuals();
    scheduleLiveScan();
  }

  if (syncChannel) {
    syncChannel.onmessage = (ev) => applyIncomingSync(ev.data);
  }

  // Fallback room poll only when WebSocket isn't active
  if (window.location.protocol.startsWith("http")) {
    setInterval(() => {
      if (document.hidden) return;
      if (wsSocket && wsSocket.readyState === WebSocket.OPEN) return;
      fetch(`/api/sync?room=${encodeURIComponent(state.roomId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && data.stamp) applyIncomingSync(data);
        })
        .catch(() => {});
    }, 2200);
  }

  // =========================================================================
  // Resizable Split Panes
  // =========================================================================
  function initResizers() {
    const resizers = document.querySelectorAll(".resizer");
    resizers.forEach((resizer) => {
      resizer.addEventListener("mousedown", (e) => {
        e.preventDefault();
        const side = resizer.dataset.resize;
        const leftPane = side === "left" ? el.panes.question : el.panes.editor;
        const rightPane = side === "left" ? el.panes.editor : el.panes.analysis;
        const startX = e.clientX;
        const startLeftW = leftPane.getBoundingClientRect().width;
        const startRightW = rightPane.getBoundingClientRect().width;
        resizer.classList.add("dragging");

        function onMove(moveEvent) {
          const dx = moveEvent.clientX - startX;
          const newLeft = Math.max(240, startLeftW + dx);
          const newRight = Math.max(240, startRightW - dx);
          leftPane.style.flex = `0 0 ${newLeft}px`;
          rightPane.style.flex = `0 0 ${newRight}px`;
        }

        function onUp() {
          resizer.classList.remove("dragging");
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
        }

        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
      });
    });
  }

  // =========================================================================
  // Editor Ergonomics (Tab, Enter Auto-Indent, Bracket Auto-Close)
  // =========================================================================
  function handleEditorKeydown(e) {
    const ta = el.codeEditor;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const val = ta.value;

    if (e.key === "Tab") {
      e.preventDefault();
      const indent = "    ";
      ta.value = val.slice(0, start) + indent + val.slice(end);
      ta.selectionStart = ta.selectionEnd = start + indent.length;
      onCodeChanged();
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const lineStart = val.lastIndexOf("\n", start - 1) + 1;
      const currentLine = val.slice(lineStart, start);
      const leadingSpaces = currentLine.match(/^(\s*)/)[1];
      const needsExtra = /[:{]\s*$/.test(currentLine);
      const insertion = "\n" + leadingSpaces + (needsExtra ? "    " : "");
      ta.value = val.slice(0, start) + insertion + val.slice(end);
      ta.selectionStart = ta.selectionEnd = start + insertion.length;
      onCodeChanged();
      return;
    }

    const pairs = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'" };
    if (pairs[e.key] && start === end) {
      e.preventDefault();
      ta.value = val.slice(0, start) + e.key + pairs[e.key] + val.slice(end);
      ta.selectionStart = ta.selectionEnd = start + 1;
      onCodeChanged();
    }
  }

  function onCodeChanged() {
    state.code = el.codeEditor.value;
    const key = draftKey(state.customMode ? "custom" : state.problemId, state.lang);
    localStorage.setItem(key, state.code);
    renderEditorVisuals();
    scheduleLiveScan();
    broadcastState();
  }

  // =========================================================================
  // Optional AI Deep Mentor
  // =========================================================================
  function getAiConfig() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.aiConfig) || "{}");
    } catch {
      return {};
    }
  }

  async function triggerAiDeepMentor() {
    const config = getAiConfig();
    if (!config.apiKey) {
      el.settingsModal.classList.remove("hidden");
      return;
    }

    el.aiMentorCard.classList.remove("hidden");
    el.aiMentorStatus.textContent = "Thinking...";
    el.aiMentorStatus.className = "badge badge-warn";
    el.aiMentorContent.innerHTML = `<p class="muted-text">Consulting AI Deep Mentor...</p>`;

    const problem = getCurrentProblem();
    try {
      const data = await window.CodeAnalyzer.fetchAIMentorAnalysis({
        code: el.codeEditor.value,
        lang: state.lang,
        questionTitle: state.customMode ? state.customQuestion.title : problem.title,
        questionBody: state.customMode ? state.customQuestion.statement : problem.statement,
        constraints: state.customMode ? state.customQuestion.constraints : problem.constraints.join("; "),
        config
      });

      el.aiMentorStatus.textContent = "Complete";
      el.aiMentorStatus.className = "badge badge-optimal";
      el.aiMentorContent.innerHTML = `
        <div class="insight-box">
          <strong>Time:</strong> <code>${escapeHtml(data.timeComplexity || "—")}</code> &nbsp;|&nbsp;
          <strong>Space:</strong> <code>${escapeHtml(data.spaceComplexity || "—")}</code><br>
          <strong>What it asks:</strong> ${escapeHtml(data.whatQuestionAsks || "")}
        </div>
        <p><strong>Critique:</strong> ${escapeHtml(data.currentApproachCritique || "")}</p>
        <p><strong>How to improve:</strong> ${escapeHtml(data.betterApproach || "")}</p>
        ${data.betterCode ? `<pre class="better-code-pre"><code>${highlightSyntax(data.betterCode, state.lang)}</code></pre>` : ""}
        ${Array.isArray(data.cleanCodeTips) ? `<ul class="bullet-list">${data.cleanCodeTips.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>` : ""}
      `;
    } catch (err) {
      el.aiMentorStatus.textContent = "Error";
      el.aiMentorStatus.className = "badge badge-danger";
      el.aiMentorContent.innerHTML = `<p class="muted-text">${escapeHtml(err.message)}. Check your AI Key settings.</p>`;
    }
  }

  // =========================================================================
  // Initialization & Event Wiring
  // =========================================================================
  function setLayout(layoutName) {
    state.layout = layoutName;
    el.workspace.className = `workspace layout-${layoutName}`;
    // Reset inline widths when changing layout presets
    Object.values(el.panes).forEach((p) => (p.style.flex = ""));
    el.layoutBtns.forEach((b) => b.classList.toggle("active", b.dataset.layout === layoutName));
  }

  function init() {
    // Populate Problem Selector
    el.problemSelect.innerHTML = window.PROBLEMS.map(
      (p) => `<option value="${p.id}">${escapeHtml(p.title)} (${p.difficulty})</option>`
    ).join("");

    // Populate Language Selector
    el.langSelect.innerHTML = window.SUPPORTED_LANGUAGES.map(
      (l) => `<option value="${l.id}">${escapeHtml(l.name)}</option>`
    ).join("");

    // Restore Appearance Preference (light | dark | system device preference)
    const colorSchemeQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    function applyThemePreference(pref) {
      const normalized = pref === "light" || pref === "dark" || pref === "system" ? pref : "system";
      localStorage.setItem(STORAGE_KEYS.themePref, normalized);
      const isDark =
        normalized === "dark" ||
        (normalized === "system" && colorSchemeQuery && colorSchemeQuery.matches);
      const resolved = isDark ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", resolved);

      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute("content", isDark ? "#06070c" : "#eef2ff");

      el.themeOpts.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.themePref === normalized);
      });
    }

    const savedPref = localStorage.getItem(STORAGE_KEYS.themePref) || "system";
    applyThemePreference(savedPref);

    if (colorSchemeQuery) {
      const onDeviceThemeChange = () => {
        if ((localStorage.getItem(STORAGE_KEYS.themePref) || "system") === "system") {
          applyThemePreference("system");
        }
      };
      if (colorSchemeQuery.addEventListener) {
        colorSchemeQuery.addEventListener("change", onDeviceThemeChange);
      } else if (colorSchemeQuery.addListener) {
        colorSchemeQuery.addListener(onDeviceThemeChange);
      }
    }

    // URL query params for companion windows
    const params = new URLSearchParams(window.location.search);
    if (params.get("layout")) setLayout(params.get("layout"));
    if (params.get("pane")) {
      const target = params.get("pane");
      el.mobileTabs.forEach((t) => t.classList.toggle("active", t.dataset.pane === target));
      Object.entries(el.panes).forEach(([k, p]) => p.classList.toggle("active-mobile", k === target));
    }

    // 3D Intro Promo Controller: C/(n) -> CodeLens
    let introDismissTimer = null;
    let introHideTimer = null;

    function dismissIntro(immediate = false) {
      if (!el.introOverlay) return;
      clearTimeout(introDismissTimer);
      clearTimeout(introHideTimer);
      if (immediate) {
        el.introOverlay.classList.add("hidden");
        el.introOverlay.classList.remove("is-exiting");
        return;
      }
      el.introOverlay.classList.add("is-exiting");
      introHideTimer = setTimeout(() => {
        el.introOverlay.classList.add("hidden");
        el.introOverlay.classList.remove("is-exiting");
      }, 540);
    }

    function playIntroPromo() {
      if (!el.introOverlay) return;
      clearTimeout(introDismissTimer);
      clearTimeout(introHideTimer);
      // Reset CSS animations cleanly by cloning the animated stage
      const stage = el.introOverlay.querySelector(".intro-stage");
      if (stage) {
        const freshStage = stage.cloneNode(true);
        stage.parentNode.replaceChild(freshStage, stage);
      }
      el.introOverlay.classList.remove("hidden", "is-exiting");
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      introDismissTimer = setTimeout(() => dismissIntro(false), reduced ? 900 : 3650);
    }

    const skipByQuery = params.get("skipIntro") === "1" || Boolean(params.get("layout"));
    if (skipByQuery) {
      dismissIntro(true);
    } else {
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      introDismissTimer = setTimeout(() => dismissIntro(false), reduced ? 900 : 3650);
    }

    // Transparent Glass Mode (for side-by-side / overlay with LeetCode, Codeforces, etc.)
    function applyGlassMode(enabled, alphaPercent) {
      const isGlass = Boolean(enabled);
      const pct = Math.min(95, Math.max(15, Number(alphaPercent) || 35));
      localStorage.setItem(STORAGE_KEYS.glassMode, isGlass ? "1" : "0");
      localStorage.setItem(STORAGE_KEYS.glassAlpha, String(pct));

      document.documentElement.setAttribute("data-transparent", isGlass ? "true" : "false");
      document.documentElement.style.setProperty("--glass-alpha", (pct / 100).toFixed(2));

      if (el.glassModeBtn) {
        el.glassModeBtn.classList.toggle("btn-glass-active", isGlass);
        el.glassModeBtn.textContent = isGlass ? `🪟 Glass ${pct}%` : "🪟 Glass";
      }
      if (el.glassOpacitySlider) {
        el.glassOpacitySlider.value = String(pct);
        el.glassOpacitySlider.classList.toggle("hidden", !isGlass);
      }
    }

    const initialGlass = params.get("glass") === "1" || localStorage.getItem(STORAGE_KEYS.glassMode) === "1";
    const initialAlpha = localStorage.getItem(STORAGE_KEYS.glassAlpha) || "35";
    applyGlassMode(initialGlass, initialAlpha);

    if (el.glassModeBtn) {
      el.glassModeBtn.addEventListener("click", () => {
        const currentlyOn = document.documentElement.getAttribute("data-transparent") === "true";
        applyGlassMode(!currentlyOn, el.glassOpacitySlider ? el.glassOpacitySlider.value : 35);
      });
    }
    if (el.glassOpacitySlider) {
      el.glassOpacitySlider.addEventListener("input", () => {
        applyGlassMode(true, el.glassOpacitySlider.value);
      });
    }

    // Floating Always-On-Top Mentor (Document Picture-in-Picture when supported, else synced companion window)
    if (el.floatMentorBtn) {
      el.floatMentorBtn.addEventListener("click", async () => {
        if ("documentPictureInPicture" in window) {
          try {
            const pipWin = await window.documentPictureInPicture.requestWindow({ width: 460, height: 680 });
            const pipDoc = pipWin.document;
            pipDoc.documentElement.setAttribute("data-theme", document.documentElement.getAttribute("data-theme") || "dark");
            if (document.documentElement.getAttribute("data-transparent") === "true") {
              pipDoc.documentElement.setAttribute("data-transparent", "true");
              pipDoc.documentElement.style.setProperty("--glass-alpha", document.documentElement.style.getPropertyValue("--glass-alpha") || "0.35");
            }

            // Copy styles so the PiP window looks identical
            document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
              pipDoc.head.appendChild(node.cloneNode(true));
            });

            const container = pipDoc.createElement("div");
            container.style.cssText = "height:100vh;display:flex;flex-direction:column;padding:8px;box-sizing:border-box;";
            const pane = el.panes.analysis;
            const placeholder = document.createComment("pip-analysis-placeholder");
            pane.parentNode.insertBefore(placeholder, pane);
            pane.style.flex = "1 1 100%";
            container.appendChild(pane);
            pipDoc.body.appendChild(container);

            pipWin.addEventListener("pagehide", () => {
              if (placeholder.parentNode) {
                pane.style.flex = "";
                placeholder.parentNode.insertBefore(pane, placeholder);
                placeholder.remove();
              }
            });
            return;
          } catch {
            // Fall through to companion window
          }
        }
        const base = window.location.href.split("?")[0];
        window.open(
          `${base}?layout=focus-mentor&glass=1&skipIntro=1&room=${encodeURIComponent(state.roomId)}`,
          "codelens-float-mentor",
          "width=480,height=740"
        );
      });
    }

    if (el.skipIntroBtn) {
      el.skipIntroBtn.addEventListener("click", () => dismissIntro(false));
    }
    if (el.brandReplayBtn) {
      el.brandReplayBtn.addEventListener("click", playIntroPromo);
      el.brandReplayBtn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          playIntroPromo();
        }
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && el.introOverlay && !el.introOverlay.classList.contains("hidden")) {
        dismissIntro(false);
      }
    });

    // Initial render
    renderQuestionPane();
    loadCodeForCurrentSelection();
    runLiveAnalysis();
    initResizers();

    // Events
    el.problemSelect.addEventListener("change", () => {
      state.customMode = false;
      state.problemId = el.problemSelect.value;
      resetRunnerPanel();
      renderQuestionPane();
      loadCodeForCurrentSelection();
      runLiveAnalysis();
      broadcastState();
    });

    el.customModeBtn.addEventListener("click", () => {
      state.customMode = !state.customMode;
      resetRunnerPanel();
      renderQuestionPane();
      loadCodeForCurrentSelection();
      runLiveAnalysis();
      broadcastState();
    });

    const onCustomFieldChange = () => {
      state.customQuestion = {
        title: el.customTitleInput.value,
        statement: el.customStatementInput.value,
        constraints: el.customConstraintsInput.value
      };
      const parsed = window.CodeAnalyzer.analyzeQuestionText(
        state.customQuestion.title,
        state.customQuestion.statement,
        state.customQuestion.constraints
      );
      el.customDecodedSummary.textContent = `${parsed.inferredPattern.name}: ${parsed.inferredPattern.asks}`;
      el.customDecodedBudget.textContent = parsed.budgetRule;
      scheduleLiveScan();
      broadcastState();
    };
    el.customTitleInput.addEventListener("input", onCustomFieldChange);
    el.customStatementInput.addEventListener("input", onCustomFieldChange);
    el.customConstraintsInput.addEventListener("input", onCustomFieldChange);

    el.langSelect.addEventListener("change", () => {
      state.lang = el.langSelect.value;
      resetRunnerPanel();
      loadCodeForCurrentSelection();
      runLiveAnalysis();
      broadcastState();
    });

    el.autoDetectToggle.addEventListener("change", () => {
      state.autoDetect = el.autoDetectToggle.checked;
      renderEditorVisuals();
      runLiveAnalysis();
    });

    el.codeEditor.addEventListener("input", onCodeChanged);
    el.codeEditor.addEventListener("keydown", handleEditorKeydown);
    el.codeEditor.addEventListener("scroll", () => {
      el.highlightLayer.scrollTop = el.codeEditor.scrollTop;
      el.highlightLayer.scrollLeft = el.codeEditor.scrollLeft;
      el.lineNumbers.scrollTop = el.codeEditor.scrollTop;
    });

    if (el.pasteScanBtn) {
      el.pasteScanBtn.addEventListener("click", async () => {
        try {
          const text = await navigator.clipboard.readText();
          if (text && text.trim()) {
            el.codeEditor.value = text;
            onCodeChanged();
            runLiveAnalysis();
            el.pasteScanBtn.textContent = "✓ Scanned";
            setTimeout(() => (el.pasteScanBtn.textContent = "📋 Paste"), 1300);
            return;
          }
        } catch {}
        el.codeEditor.focus();
      });
    }
    el.analyzeNowBtn.addEventListener("click", runLiveAnalysis);
    el.resetCodeBtn.addEventListener("click", () => {
      loadCodeForCurrentSelection(true);
      onCodeChanged();
    });
    el.runCodeBtn.addEventListener("click", runTests);
    el.toggleRunnerBtn.addEventListener("click", () => {
      el.runnerDrawer.classList.toggle("collapsed");
    });

    el.revealAskBtn.addEventListener("click", () => {
      el.questionDecoderBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    el.toggleCompareBtn.addEventListener("click", () => {
      state.showCompare = !state.showCompare;
      el.betterCodeContainer.classList.toggle("hidden", state.showCompare);
      el.compareContainer.classList.toggle("hidden", !state.showCompare);
      el.toggleCompareBtn.textContent = state.showCompare ? "Optimal Only" : "Compare";
    });

    el.copyBetterBtn.addEventListener("click", async () => {
      if (!state.lastAnalysis?.recommendation?.betterCode) return;
      try {
        await navigator.clipboard.writeText(state.lastAnalysis.recommendation.betterCode);
        el.copyBetterBtn.textContent = "Copied!";
        setTimeout(() => (el.copyBetterBtn.textContent = "Copy"), 1300);
      } catch {}
    });

    el.applyBetterBtn.addEventListener("click", () => {
      if (!state.lastAnalysis?.recommendation?.betterCode) return;
      el.codeEditor.value = state.lastAnalysis.recommendation.betterCode;
      onCodeChanged();
    });

    el.layoutBtns.forEach((btn) => {
      btn.addEventListener("click", () => setLayout(btn.dataset.layout));
    });

    el.mobileTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.pane;
        el.mobileTabs.forEach((t) => t.classList.toggle("active", t === tab));
        Object.entries(el.panes).forEach(([k, p]) => p.classList.toggle("active-mobile", k === target));
      });
    });

    el.themeOpts.forEach((btn) => {
      btn.addEventListener("click", () => {
        applyThemePreference(btn.dataset.themePref);
      });
    });

    // Multi-display modal & WebSocket Room Sync
    function buildRoomShareUrl(baseUrl) {
      const clean = baseUrl.split("?")[0];
      return `${clean}?room=${encodeURIComponent(state.roomId)}`;
    }

    el.multiDisplayBtn.addEventListener("click", async () => {
      el.multiDisplayModal.classList.remove("hidden");
      el.roomInput.value = state.roomId;
      el.wsRelayInput.value = localStorage.getItem(STORAGE_KEYS.wsRelay) || "";
      let displayUrl = window.location.href.split("?")[0];
      if (window.location.protocol.startsWith("http")) {
        try {
          const res = await fetch("/api/health");
          if (res.ok) {
            const info = await res.json();
            if (info.lanUrl && window.location.hostname === "localhost") {
              displayUrl = info.lanUrl;
            }
            el.lanNote.textContent = info.websocket
              ? "WebSocket server active! Open this Room URL on a second screen, tablet, or phone for instant real-time sync."
              : "Deployed in serverless mode: same-device tabs sync via BroadcastChannel, and cross-device rooms sync via /api/sync (or add a wss:// relay above).";
          }
        } catch {}
      } else {
        el.lanNote.textContent = "Tip: Run `python3 server.py` for WebSocket sync across devices.";
      }
      el.lanUrlInput.value = buildRoomShareUrl(displayUrl);
    });

    const switchRoom = (newRoom) => {
      state.roomId = (newRoom || "default").trim() || "default";
      el.roomInput.value = state.roomId;
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set("room", state.roomId);
      window.history.replaceState({}, "", nextUrl.toString());
      el.lanUrlInput.value = buildRoomShareUrl(el.lanUrlInput.value || window.location.href);
      connectWebSocket();
      broadcastState();
    };

    el.applyRoomBtn.addEventListener("click", () => switchRoom(el.roomInput.value));
    el.newRoomBtn.addEventListener("click", () => {
      switchRoom("room-" + Math.random().toString(36).slice(2, 7));
    });
    el.saveWsRelayBtn.addEventListener("click", () => {
      const val = el.wsRelayInput.value.trim();
      if (val) localStorage.setItem(STORAGE_KEYS.wsRelay, val);
      else localStorage.removeItem(STORAGE_KEYS.wsRelay);
      connectWebSocket();
    });

    el.openEditorWindowBtn.addEventListener("click", () => {
      const base = window.location.href.split("?")[0];
      window.open(`${base}?layout=focus-mentor&room=${encodeURIComponent(state.roomId)}`, "codelens-mentor", "width=1000,height=760");
    });

    el.openPracticeWindowBtn.addEventListener("click", () => {
      const base = window.location.href.split("?")[0];
      window.open(`${base}?layout=focus-code&room=${encodeURIComponent(state.roomId)}`, "codelens-practice", "width=1000,height=760");
    });

    connectWebSocket();

    el.copyLanUrlBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(el.lanUrlInput.value);
        el.copyLanUrlBtn.textContent = "Copied!";
        setTimeout(() => (el.copyLanUrlBtn.textContent = "Copy"), 1300);
      } catch {}
    });

    // Settings Modal
    el.settingsBtn.addEventListener("click", () => {
      const cfg = getAiConfig();
      el.aiProviderSelect.value = cfg.provider || "gemini";
      el.aiModelInput.value = cfg.model || "gemini-2.5-flash";
      el.aiKeyInput.value = cfg.apiKey || "";
      el.aiEndpointInput.value = cfg.endpoint || "";
      el.settingsModal.classList.remove("hidden");
    });

    el.saveAiSettingsBtn.addEventListener("click", () => {
      const cfg = {
        provider: el.aiProviderSelect.value,
        model: el.aiModelInput.value.trim(),
        apiKey: el.aiKeyInput.value.trim(),
        endpoint: el.aiEndpointInput.value.trim()
      };
      localStorage.setItem(STORAGE_KEYS.aiConfig, JSON.stringify(cfg));
      el.settingsModal.classList.add("hidden");
    });

    el.clearAiSettingsBtn.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEYS.aiConfig);
      el.aiKeyInput.value = "";
      el.settingsModal.classList.add("hidden");
    });

    el.aiDeepAnalyzeBtn.addEventListener("click", triggerAiDeepMentor);

    document.querySelectorAll(".close-modal").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById(btn.dataset.close).classList.add("hidden");
      });
    });

    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.classList.add("hidden");
      });
    });
  }

  init();
})();
