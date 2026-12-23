# DevFest Bali 2026 — Workshop Starter Pack

Everything in this folder is plain text, Markdown, HTML, CSS, JavaScript, JSON, and Python standard library — zero installs, zero build steps, zero GitHub required.

## Folder Contents

- `roles/builder.md` — Role instructions for isolated worktree **Builder** agents (`agy`)
- `roles/reviewer.md` — Role instructions for the **Reviewer** merge-gate agent (`agy`)
- `roles/planner.md` — Stretch-goal role instructions for a **Planner** agent (`agy`)
- `prompts/00-agentic-setup.txt` — **Step 1 (Default Agentic):** Full bootstrap prompt (checks/installs `herdr`, initializes local `git init -b main`, creates modular skeleton + `board.html`/`board.json`, starts headless `devfest26` session)
- `prompts/00b-spawn-agents.txt` — **Step 3:** Spawn and brief `builder` + `reviewer` inside `devfest26`
- `prompts/01-tiny-handoff.txt` — **Step 4:** Tiny handoff smoke test (`hello.txt` → `PASS`)
- `prompts/02-parallel-tasks.txt` — **Step 5:** Launch **3 parallel Git worktree tickets** (`T1`, `T2`, `T3`) concurrently, update local `board.json`/`BOARD.md`, and pause for human approval
- `prompts/02b-approve-finalize.txt` — **Step 6:** Human-in-the-loop approval & merge (`git merge --no-ff`) + worktree cleanup
- `prompts/02-main-app.txt` — Alternative single-task prompt (Manual mode reference)
- `prompts/03-stretch-api.txt` — Stretch goal: Add a Python standard-library API (`http.server`)
- `finished/` — Complete catch-up version (`index.html`, `style.css`, `sessions.js`, `filters.js`, `bookmarks.js`, `app.js`, `board.html`, `board.json`, plus `stretch-api/server.py`)

## Quick Catch-Up

If you fall behind during the workshop, serve `finished/` locally:

```bash
python3 -m http.server 8080 --directory finished
```

Then open `http://localhost:8080/board.html` (local PR board) and `http://localhost:8080/index.html` (Session Tracker app).
