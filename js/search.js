/* Interactive Search and Filters page */

const filterState = {
  status: "all",
  category: "",
  location: "",
  dateWindow: "",
  keyword: ""
};

function matchesDateWindow(item, windowKey) {
  if (!windowKey || windowKey === "30d") return true;
  if (windowKey === "24h") return item.timeBucket === "24h";
  if (windowKey === "7d") return item.timeBucket === "24h" || item.timeBucket === "7d";
  return true;
}

function applySearchFilters() {
  const allItems = getItems().filter(
    (item) => (item.approvalStatus || "Approved") === "Approved" && canViewResolvedItem(item)
  );
  const savedIds = getSavedIds();
  const grid = document.getElementById("searchResultsGrid");
  const countEl = document.getElementById("resultsCount");
  const emptyEl = document.getElementById("searchEmpty");

  const filtered = allItems.filter((item) => {
    if (filterState.status !== "all" && item.status !== filterState.status) {
      return false;
    }
    if (filterState.category && item.category !== filterState.category) {
      return false;
    }
    if (filterState.location && item.locationGroup !== filterState.location) {
      return false;
    }
    if (!matchesDateWindow(item, filterState.dateWindow)) {
      return false;
    }
    if (filterState.keyword) {
      const q = filterState.keyword.toLowerCase();
      const haystack = `${item.title} ${item.category} ${item.location} ${item.description}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "item" : "items"} found`;

  if (filtered.length === 0) {
    grid.innerHTML = "";
    emptyEl.classList.remove("hidden");
    return;
  }

  emptyEl.classList.add("hidden");
  grid.innerHTML = filtered.map((item) => createItemCardHTML(item, savedIds)).join("");
}

function syncChipStates() {
  document.querySelectorAll("[data-filter-group]").forEach((chip) => {
    const group = chip.getAttribute("data-filter-group");
    const value = chip.getAttribute("data-filter-value");
    chip.classList.toggle("active", filterState[group] === value);
  });
}

function initSearchPage() {
  const keywordInput = document.getElementById("searchKeywordInput");
  const resetBtn = document.getElementById("resetFiltersBtn");
  const showResultsBtn = document.getElementById("showResultsBtn");
  const clearEmptyBtn = document.getElementById("clearEmptyFiltersBtn");
  const resultsGrid = document.getElementById("searchResultsGrid");

  document.querySelectorAll("[data-filter-group]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const group = chip.getAttribute("data-filter-group");
      const value = chip.getAttribute("data-filter-value");

      if (group === "category" || group === "location") {
        filterState[group] = filterState[group] === value ? "" : value;
      } else {
        filterState[group] = value;
      }

      syncChipStates();
      applySearchFilters();
    });
  });

  if (keywordInput) {
    keywordInput.addEventListener("input", () => {
      filterState.keyword = keywordInput.value.trim();
      applySearchFilters();
    });
  }

  function resetAllFilters() {
    filterState.status = "all";
    filterState.category = "";
    filterState.location = "";
    filterState.dateWindow = "";
    filterState.keyword = "";
    if (keywordInput) keywordInput.value = "";
    syncChipStates();
    applySearchFilters();
    showToast("Filters reset");
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", resetAllFilters);
  }

  if (clearEmptyBtn) {
    clearEmptyBtn.addEventListener("click", resetAllFilters);
  }

  if (showResultsBtn) {
    showResultsBtn.addEventListener("click", () => {
      applySearchFilters();
      const resultsSection = document.getElementById("resultsSection");
      if (resultsSection) {
        resultsSection.scrollIntoView({ behavior: "smooth" });
      }
    });
  }

  if (resultsGrid) {
    resultsGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-bookmark]");
      if (!btn) return;
      e.preventDefault();
      toggleBookmark(btn.getAttribute("data-bookmark"));
      applySearchFilters();
    });
  }

  syncChipStates();
  applySearchFilters();
}

document.addEventListener("app:data-ready", initSearchPage);
