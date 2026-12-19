/* Home / Explore Feed interactions */

let activeStatusFilter = "all";
let searchTerm = "";
let sortOrder = "latest";

function renderExploreFeed() {
  const grid = document.getElementById("feedGrid");
  const emptyState = document.getElementById("feedEmpty");
  const allBtn = document.getElementById("filterAll");
  const lostBtn = document.getElementById("filterLost");
  const foundBtn = document.getElementById("filterFound");

  if (!grid) return;

  const allItems = getItems();
  const savedIds = getSavedIds();

  const lostCount = allItems.filter((item) => item.status === "lost").length;
  const foundCount = allItems.filter((item) => item.status === "found").length;

  allBtn.textContent = `All (${allItems.length})`;
  lostBtn.innerHTML = `<span class="status-dot dot-lost"></span> Lost (${lostCount})`;
  foundBtn.innerHTML = `<span class="status-dot dot-found"></span> Found (${foundCount})`;

  let filtered = allItems.filter((item) => {
    const matchesStatus =
      activeStatusFilter === "all" ? true : item.status === activeStatusFilter;
    const query = searchTerm.toLowerCase();
    const matchesQuery =
      !query ||
      item.title.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      item.location.toLowerCase().includes(query) ||
      (item.tag && item.tag.toLowerCase().includes(query));
    return matchesStatus && matchesQuery;
  });

  if (sortOrder === "oldest") {
    filtered = [...filtered].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  } else if (sortOrder === "title") {
    filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title));
  } else {
    filtered = [...filtered].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  if (filtered.length === 0) {
    grid.innerHTML = "";
    if (allItems.length === 0) {
      emptyState.querySelector("h3").textContent = "No reports yet";
      emptyState.querySelector("p").textContent = "New lost and found reports will appear here.";
    } else {
      emptyState.querySelector("h3").textContent = "No matching items";
      emptyState.querySelector("p").textContent = "Try clearing your search or checking advanced campus filters.";
    }
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  grid.innerHTML = filtered.map((item) => createItemCardHTML(item, savedIds)).join("");
}

function initExploreFeed() {
  const statusButtons = document.querySelectorAll("[data-status-filter]");
  const searchInput = document.getElementById("feedSearchInput");
  const sortSelect = document.getElementById("feedSortSelect");
  const grid = document.getElementById("feedGrid");

  statusButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      statusButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeStatusFilter = btn.getAttribute("data-status-filter");
      renderExploreFeed();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchTerm = searchInput.value.trim();
      renderExploreFeed();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      sortOrder = sortSelect.value;
      renderExploreFeed();
    });
  }

  if (grid) {
    grid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-bookmark]");
      if (!btn) return;
      e.preventDefault();
      const itemId = btn.getAttribute("data-bookmark");
      toggleBookmark(itemId);
      renderExploreFeed();
    });
  }

  renderExploreFeed();
}

document.addEventListener("app:data-ready", initExploreFeed);
