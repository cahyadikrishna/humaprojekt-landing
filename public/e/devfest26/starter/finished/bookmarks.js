// Ticket T3 (feat/t3-bookmarks) — localStorage Bookmarks & Personal Notes
(() => {
  "use strict";

  const STORAGE_KEY = "devfest26-session-tracker-v2";

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { bookmarks: [], notes: {} };
      const parsed = JSON.parse(raw);
      return {
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {}
      };
    } catch (_) {
      return { bookmarks: [], notes: {} };
    }
  }

  let data = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function isBookmarked(id) {
    return data.bookmarks.includes(id);
  }

  function toggleBookmark(id) {
    if (isBookmarked(id)) {
      data.bookmarks = data.bookmarks.filter((x) => x !== id);
    } else {
      data.bookmarks.push(id);
    }
    saveState();
    return isBookmarked(id);
  }

  function getNote(id) {
    return data.notes[id] || "";
  }

  function setNote(id, value) {
    data.notes[id] = value;
    saveState();
  }

  function count() {
    return data.bookmarks.length;
  }

  function bindCardEvents(gridEl, onBookmarkChanged) {
    if (!gridEl) return;

    gridEl.querySelectorAll("[data-bookmark-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleBookmark(btn.dataset.bookmarkToggle);
        if (typeof onBookmarkChanged === "function") onBookmarkChanged();
      });
    });

    gridEl.querySelectorAll("[data-note-input]").forEach((ta) => {
      ta.addEventListener("input", () => {
        setNote(ta.dataset.noteInput, ta.value);
      });
    });
  }

  window.DevFestBookmarks = {
    isBookmarked,
    toggleBookmark,
    getNote,
    setNote,
    count,
    bindCardEvents
  };
})();
