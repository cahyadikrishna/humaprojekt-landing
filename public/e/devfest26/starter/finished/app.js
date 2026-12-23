// Coordinator — Connects T1 (sessions.js), T2 (filters.js), and T3 (bookmarks.js)
(() => {
  "use strict";

  const state = {
    track: "All",
    query: "",
    bookmarkedOnly: false
  };

  const filtersBar = document.getElementById("filters-bar");
  const statsBar = document.getElementById("stats-bar");
  const sessionsGrid = document.getElementById("sessions-grid");

  function render(opts = {}) {
    const sessionsApi = window.DevFestSessions;
    const filtersApi = window.DevFestFilters;
    const bookmarkApi = window.DevFestBookmarks;

    const allSessions = sessionsApi ? sessionsApi.list() : [];
    const savedCount = bookmarkApi ? bookmarkApi.count() : 0;

    if (!opts.preserveFocus && filtersApi) {
      filtersApi.renderControls(filtersBar, state, savedCount, render);
    } else {
      const savedBtn = document.getElementById("saved-only-btn");
      if (savedBtn) savedBtn.textContent = `★ Saved Only (${savedCount})`;
    }

    const visible = filtersApi
      ? filtersApi.applyFilters(allSessions, state, bookmarkApi)
      : allSessions;

    if (statsBar) {
      statsBar.textContent = `Showing ${visible.length} of ${allSessions.length} sessions · ${savedCount} bookmarked`;
    }

    if (!sessionsGrid) return;
    if (!visible.length) {
      sessionsGrid.innerHTML = filtersApi
        ? filtersApi.renderEmptyState()
        : `<div class="empty-state"><h3>No sessions loaded yet</h3></div>`;
      return;
    }

    sessionsGrid.innerHTML = visible
      .map((s) => sessionsApi.renderCard(s, bookmarkApi))
      .join("");

    if (bookmarkApi) {
      bookmarkApi.bindCardEvents(sessionsGrid, () => render());
    }
  }

  render();
})();
