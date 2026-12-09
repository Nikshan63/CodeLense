# ⚡ CodeLens

**Live Code Analyzer, Big-O Complexity Scanner & Better Approach Mentor — across any language and any display.**

CodeLens gives you a LeetCode-style workspace where you read (or paste) a coding question, write your solution in **Python, JavaScript, TypeScript, Java, C++, Go, or Rust**, and watch an instant live mentor scan your code as you type:

- **Time & Space Complexity Detection**: Spots nested loops (`O(n²)` / `O(n³)`), unmemoized branching recursion (`O(2^n)`), amortized sliding windows (`O(n)`), binary search (`O(log n)`), sorting (`O(n log n)`), hash structures, and hidden quadratic bottlenecks (`x in list`, `.includes()`, `.pop(0)`, `while ... replace()`).
- **What the Question Is Actually Asking**: Translates problem statements into core mental models, invariants, and input-size complexity budgets (e.g., why `n <= 10^5` causes `O(n²)` to TLE).
- **Better Approach & Cleaner Code**: Compares your current approach against the optimal strategy, explains *how* to make the mental leap, and shows clean, idiomatic code in your chosen language with **Compare** and **Apply to Editor** actions.
- **Custom / Any-Question Mode**: Paste any LeetCode, HackerRank, Codeforces, or interview problem to decode its constraints and algorithmic pattern live.
- **Live Test Execution**: Runs JavaScript tests directly in the browser and Python tests via `/api/run-python` (both locally and on Vercel Python Serverless Functions).
- **Real-Time Multi-Display WebSocket Sync**: Open CodeLens on two monitors, a laptop + tablet, or multiple browser windows with room-based synchronization (`ws://.../ws?room=<id>`, `BroadcastChannel`, and `/api/sync`).
- **Creative 3D `C/(n)` → `CodeLens` Intro & Appearance Preferences**: Opens with a 3D symbol-by-symbol morph (`C` → `Code`, `/` → `L`, `(n)` lens ring → `ens`), skippable or replayable anytime by clicking the header logo, paired with **Syne / Outfit / JetBrains Mono** typography and **Light / Dark / Device** theme switching across Chrome, Safari, Firefox, Edge, and mobile browsers.
- **Transparent Glass Mode & Floating Mentor (`🪟 Glass` + `📌 Float`)**: Toggle adjustable transparency (`15%–95%`) and pop out an always-on-top floating Mentor window (via Document Picture-in-Picture or synced companion window) to understand complexity and optimal approaches side-by-side with LeetCode, Codeforces, or any external editor.
- **Zero Dependencies**: Built with pure HTML/CSS/JavaScript and Python 3 standard library—no `npm install` or `pip install` required.

---

## Project Structure

```text
CodeLens/
├── index.html          # Adaptive 3-pane workspace + Multi-Display WebSocket modal
├── styles.css          # Dark/Light themes, syntax highlighting, responsive breakpoints
├── problems.js         # Curated problems with 7-language templates & optimal solutions
├── analyzer.js         # Multi-language static complexity & pattern analyzer + optional AI hook
├── app.js              # Editor, live debounced scanner, test runner, WebSocket room client
├── server.py           # Local HTTP + native RFC 6455 WebSocket server + Python test runner
├── vercel.json         # Vercel serverless configuration
├── api/
│   ├── health.py       # Vercel health endpoint
│   ├── run-python.py   # Vercel Python serverless test runner
│   └── sync.py         # Vercel room sync API (supports optional Upstash Redis REST)
├── .gitignore
├── LICENSE
└── README.md
```

---

## Quick Start (Local with Native WebSockets)

Requires **Python 3.10+** (standard library only):

```bash
python3 server.py
```

Open `http://localhost:8000` in your browser.

### Multi-Display & Multi-Device WebSocket Sync
1. Click **🖥 Sync** in the top-right bar.
2. Open a companion window (**Open Companion Analysis Window** or **Open Companion Code Window**) on a second monitor, **or** open the Shareable Room URL (`http://<your-lan-ip>:8000/?room=default`) on an iPad/phone on the same Wi-Fi.
3. Both displays connect over native WebSockets (`/ws?room=...`) and sync your problem, language, code edits, and live complexity analysis in real time.

---

## Deploying to Vercel

CodeLens is pre-configured for **Vercel** (`vercel.json` + Python serverless functions in `api/`):

### Option A: Deploy via Vercel GitHub Integration (Recommended)
1. Push this repository to GitHub (see below).
2. Go to [vercel.com/new](https://vercel.com/new) and import your `CodeLens` GitHub repository.
3. Leave Framework Preset as **Other** and click **Deploy**.

### Option B: Deploy via Vercel CLI
```bash
npm i -g vercel
vercel --prod
```

> **Note on WebSockets & Vercel Serverless:**
> Vercel serves the static frontend, runs live code analysis in the browser, and executes Python tests via `api/run-python.py`. Because Vercel Serverless Functions are stateless and do not host persistent `wss://` WebSocket connections directly:
> - **Same-device multi-window sync** works automatically via `BroadcastChannel`.
> - **Cross-device room sync on Vercel** uses `api/sync.py` (optionally set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Vercel Environment Variables for durable cross-instance sync), **or** paste any self-hosted `wss://.../ws` relay URL (e.g., `server.py` hosted on Render/Railway/Fly.io) into **🖥 Sync → External WebSocket Relay URL**.

---

## Pushing to GitHub

Run these commands inside the project folder:

```bash
git init
git add .
git commit -m "Initial commit: CodeLens live analyzer, WebSocket sync, and Vercel setup"
git branch -M main
git remote add origin https://github.com/<your-username>/CodeLens.git
git push -u origin main
```

---

## Optional: AI Deep Mentor

CodeLens works **100% offline** with its built-in multi-language analyzer. If you want generative AI feedback on arbitrary unseen problems, click **⚙ AI Key** in the top bar and enter a **Google Gemini** or **OpenAI-compatible** API key (stored only in your browser's `localStorage`).

---

## License

MIT — see [LICENSE](LICENSE).
