// Ticket T2 (feat/t2-filters) — Track Filter Pills & Live Keyword Search
(() => {
  "use strict";

  const TRACKS = ["All", "AI/ML", "Cloud", "Web", "Mobile"];

  function applyFilters(sessions, state, bookmarkApi) {
    const query = (state.query || "").trim().toLowerCase();
    return sessions.filter((s) => {
      if (state.track !== "All" && s.track !== state.track) return false;
      if (state.bookmarkedOnly && bookmarkApi && !bookmarkApi.isBookmarked(s.id)) return false;
      if (query) {
        const hay = `${s.title} ${s.summary} ${s.room} ${s.speaker} ${s.track}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  function renderControls(container, state, bookmarkCount, onChange) {
    if (!container) return;

    const pillsHtml = TRACKS.map((track) => {
      const active = state.track === track;
      return `<button type="button" class="filter-pill ${active ? "active" : ""}" data-track="${track}" aria-pressed="${active}">${track}</button>`;
    }).join("");

    container.innerHTML = `
      <div class="filters-row">
        <div class="pills-group" role="group" aria-label="Filter by track">${pillsHtml}</div>
        <div class="search-group">
          <input type="search" id="session-search" class="search-input" placeholder="Search title, room, speaker..." value="${String(state.query || "").replace(/"/g, "&quot;")}" aria-label="Search sessions" />
          <button type="button" class="filter-pill ${state.bookmarkedOnly ? "active" : ""}" id="saved-only-btn" aria-pressed="${state.bookmarkedOnly}">
            ★ Saved Only (${bookmarkCount})
          </button>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-track]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.track = btn.dataset.track;
        onChange();
      });
    });

    const searchInput = container.querySelector("#session-search");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.query = e.target.value;
        onChange({ preserveFocus: true });
      });
    }

    const savedBtn = container.querySelector("#saved-only-btn");
    if (savedBtn) {
      savedBtn.addEventListener("click", () => {
        state.bookmarkedOnly = !state.bookmarkedOnly;
        onChange();
      });
    }
  }

  function renderEmptyState() {
    return `
      <div class="empty-state">
        <h3>No matching DevFest sessions</h3>
        <p>Try clearing your search query, switching back to <strong>All</strong> tracks, or turning off <strong>Saved Only</strong>.</p>
      </div>
    `;
  }

  window.DevFestFilters = {
    applyFilters,
    renderControls,
    renderEmptyState
  };
})();
