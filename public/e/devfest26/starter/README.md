# DevFest Bali 2026 — Workshop Starter Pack

Everything you need for **Herding AI Agents from the Terminal: Budget-Friendly Multi-Agent Orchestration with Herdr and Gemini**.

## Herdr Topology (Command Center + Repo Space + Per-Task Worktrees)

```text
devfest26 (Herdr session)
├── Space: command                    (~/devfest-workshop — never edits repo files directly)
│   ├── Tab 1: main-tasks             (agy Command Agent #1)
│   └── Tab 2: ui-polish (optional)   (agy Command Agent #2 — independent parallel stream)
└── Space: session-tracker            (~/devfest-workshop/session-tracker — Git repo)
    ├── [t1-sessions]                 (worktree: feat/t1-sessions → t1-builder | t1-reviewer)
    ├── [t2-filters]                  (worktree: feat/t2-filters  → t2-builder | t2-reviewer)
    └── [t3-bookmarks]                (worktree: feat/t3-bookmarks → t3-builder | t3-reviewer)
```

## Workflow at a Glance

1. **Before Step 1 (Base Terminal):** Create `~/devfest-workshop`, launch `agy`, and trust the folder once.
2. **Step 1 (Bootstrap):** Paste `prompts/00-agentic-setup.txt` — checks/installs `herdr` + `antigravity-cli` hook, creates `roles/` and `~/devfest-workshop/session-tracker` (local Git + modular skeleton + `board.html`), and boots detached `devfest26` with Spaces `command` and `session-tracker`.
3. **Step 2 (Enter Herdr & Close Tab 1):** Open a new tab, run `herdr session attach devfest26`, close your first terminal tab, and run `agy` inside `command` Tab `main-tasks`.
4. **Steps 3–4 (First Task Worktree Smoke Test):** Spawn `[t0-hello]` (`t0-builder` + `t0-reviewer`), verify `blocked` → approve → `PASS` handoff, and remove `[t0-hello]`.
5. **Step 5 (3 Parallel Worktrees):** Spawn `[t1-sessions]`, `[t2-filters]`, `[t3-bookmarks]` under `session-tracker`—each with its own `<task>-builder` and `<task>-reviewer`—running concurrently and pausing at `ready_for_approval`.
6. **Step 6 (Approve & Merge):** Merge `T1`–`T3` into `main`, remove worktrees, and preview `localhost:8080/board.html` + `index.html`.
7. **Step 7:** Detach (`ctrl+b`, `q`) and reattach (`herdr session attach devfest26`).
