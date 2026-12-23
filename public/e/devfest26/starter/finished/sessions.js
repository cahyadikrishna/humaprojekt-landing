// Ticket T1 (feat/t1-sessions) — DevFest Bali 2026 Schedule Data & Card Renderer
(() => {
  "use strict";

  const SESSIONS = [
    {
      id: "ai-herding",
      title: "Herding AI Agents from the Terminal with Herdr and Gemini",
      time: "09:30 – 11:00",
      room: "Sanur Lab A",
      track: "AI/ML",
      speaker: "Cahyadi Krishna",
      summary: "Run parallel AI agents across isolated Git worktrees inside Herdr TUI with human-in-the-loop review gates."
    },
    {
      id: "cloud-run-jobs",
      title: "Zero-to-Scale Batch Pipelines on Cloud Run Jobs",
      time: "11:15 – 12:00",
      room: "Ubud Hall",
      track: "Cloud",
      speaker: "Putu Mahendra",
      summary: "Design budget-friendly, event-driven workloads on Google Cloud without maintaining always-on clusters."
    },
    {
      id: "web-zero-dep",
      title: "Fast Offline-First Web Apps Without a Build Step",
      time: "13:00 – 13:45",
      room: "Canggu Stage",
      track: "Web",
      speaker: "Ni Luh Sari",
      summary: "Practical patterns using modern CSS, vanilla ES modules, and browser storage for resilient workshop apps."
    },
    {
      id: "ai-evals",
      title: "Practical Evals for Agentic Workflows in Production",
      time: "14:00 – 14:45",
      room: "Sanur Lab A",
      track: "AI/ML",
      speaker: "Raka Pratama",
      summary: "Measure tool-calling reliability, catch silent regressions early, and keep cloud token budgets predictable."
    },
    {
      id: "mobile-compose",
      title: "Adaptive Layouts with Jetpack Compose Across Foldables",
      time: "15:00 – 15:45",
      room: "Kuta Studio",
      track: "Mobile",
      speaker: "Dewa Ayu",
      summary: "Build clean, responsive Android screens that transition smoothly between phones, tablets, and desktop windows."
    },
    {
      id: "cloud-security",
      title: "Least-Privilege IAM & Workload Identity for Indie Builders",
      time: "16:00 – 16:45",
      room: "Ubud Hall",
      track: "Cloud",
      speaker: "Made Wijaya",
      summary: "Ditch long-lived JSON service account keys in favor of short-lived tokens for CI/CD and local CLI tooling."
    }
  ];

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function trackClass(track) {
    if (track === "AI/ML") return "track-ai";
    if (track === "Cloud") return "track-cloud";
    if (track === "Web") return "track-web";
    return "track-mobile";
  }

  function renderCard(session, bookmarkApi) {
    const saved = bookmarkApi ? bookmarkApi.isBookmarked(session.id) : false;
    const note = bookmarkApi ? bookmarkApi.getNote(session.id) : "";

    return `
      <article class="session-card ${saved ? "is-saved" : ""}" data-session-id="${esc(session.id)}">
        <div class="card-top">
          <span class="track-badge ${trackClass(session.track)}">${esc(session.track)}</span>
          <button type="button" class="bookmark-btn ${saved ? "saved" : ""}" data-bookmark-toggle="${esc(session.id)}" aria-pressed="${saved}">
            ${saved ? "★ Saved" : "☆ Bookmark"}
          </button>
        </div>
        <h3>${esc(session.title)}</h3>
        <div class="session-meta">${esc(session.time)} · ${esc(session.room)} · ${esc(session.speaker)}</div>
        <p class="session-summary">${esc(session.summary)}</p>
        <label class="note-wrap">
          <span>Personal note (auto-saved)</span>
          <textarea rows="2" placeholder="Jot down takeaways or questions..." data-note-input="${esc(session.id)}">${esc(note)}</textarea>
        </label>
      </article>
    `;
  }

  window.DevFestSessions = {
    list: () => SESSIONS.slice(),
    renderCard
  };
})();
