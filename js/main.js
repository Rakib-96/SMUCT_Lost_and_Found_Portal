// Shared helpers, crisp line SVG icons, storage, cards, and navigation

const STORAGE_KEYS = {
  user: "smuct_current_user",
  usersList: "smuct_registered_users",
  items: "smuct_items",
  savedIds: "smuct_saved_ids",
  claims: "smuct_claims",
  adminClaims: "smuct_admin_claims",
  flagged: "smuct_flagged",
  stats: "smuct_admin_stats",
  prefs: "smuct_notif_prefs"
};

const ICONS = {
  home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9.5 20v-6h5v6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  box: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M10 13h4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 19c1.2-3.2 4-4.8 7-4.8s5.8 1.6 7 4.8"/><circle cx="17" cy="9" r="2.5"/><path d="M17.5 14.5c2.2.4 3.8 1.8 4.5 4.5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/>',
  eyeOff: '<path d="M17.9 17.9A10.4 10.4 0 0 1 12 19c-6.5 0-10-7-10-7a18 18 0 0 1 5.1-5.9"/><path d="M9.9 4.2A10.2 10.2 0 0 1 12 4c6.5 0 10 7 10 7a17.5 17.5 0 0 1-2.5 3.6"/><path d="M2 2l20 20"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>',
  arrowRight: '<path d="M5 12h14"/><path d="M12 5l7 7-7 7"/>',
  building: '<path d="M3 21h18"/><path d="M5 21V8l7-4 7 4v13"/><path d="M9 12h2"/><path d="M13 12h2"/><path d="M9 16h2"/><path d="M13 16h2"/>',
  graduation: '<path d="M2 10l10-5 10 5-10 5-10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
  idCard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6.5 16c.8-1.5 4.2-1.5 5 0"/><path d="M14 10h4"/><path d="M14 14h3"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-3z"/>',
  check: '<path d="M5 12l4.5 4.5L19 7"/>',
  pin: '<path d="M12 21s-6-5.5-6-11a6 6 0 1 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
  sliders: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  filter: '<path d="M3 5h18l-7 8v5l-4 2v-7L3 5z"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4V4z"/>',
  bookmarkFilled: '<path d="M6 4h12v17l-6-4-6 4V4z" fill="currentColor"/>',
  share: '<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  camera: '<path d="M4 7h4l2-2h4l2 2h4v12H4V7z"/><circle cx="12" cy="13" r="3"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4"/><path d="M8 3v4"/><path d="M3 10h18"/>',
  laptop: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2 19h20"/>',
  key: '<circle cx="8" cy="14" r="3.5"/><path d="M11 11.5L19 4l2 2-2 2-1.5-1.5"/>',
  watch: '<circle cx="12" cy="12" r="5"/><path d="M9 7V3h6v4"/><path d="M9 17v4h6v-4"/>',
  bag: '<path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  utensils: '<path d="M7 3v18"/><path d="M4 3v6a3 3 0 0 0 6 0V3"/><path d="M17 3v18"/><path d="M17 3c2 2 2 6 0 8"/>',
  trophy: '<path d="M6 4h12v5a6 6 0 0 1-12 0V4z"/><path d="M12 15v5"/><path d="M8 20h8"/>',
  thumbsUp: '<path d="M7 11v9H4v-9h3z"/><path d="M7 11l4-7a2 2 0 0 1 2 2v5h5a2 2 0 0 1 2 2l-1.5 6a2 2 0 0 1-2 1.5H7"/>',
  file: '<path d="M6 3h8l4 4v14H6V3z"/><path d="M14 3v4h4"/>',
  checkSquare: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12l2.5 2.5L15.5 9.5"/>',
  logOut: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  alert: '<path d="M12 3L2 20h20L12 3z"/><path d="M12 9v5"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/>'
};

function iconSvg(name, extraClass) {
  const path = ICONS[name] || ICONS.check;
  const cls = extraClass ? `svg-icon ${extraClass}` : "svg-icon";
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}

function hydrateIcons() {
  document.querySelectorAll("[data-icon]").forEach((el) => {
    const name = el.getAttribute("data-icon");
    const sizeClass = el.getAttribute("data-icon-size") || "";
    el.innerHTML = iconSvg(name, sizeClass);
  });
}

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

let appItemsCache = null;
let appClaimsCache = null;
let appAdminClaimsCache = null;
let appClaimedItemIdsCache = null;

function setAppClaimedItemIds(itemIds) {
  appClaimedItemIdsCache = new Set(
    Array.isArray(itemIds) ? itemIds.map((id) => String(id)) : []
  );
}

function canViewResolvedItem(item) {
  if (item.status !== "resolved") return true;
  const user = getCurrentUser();
  if (
    user.role === "Admin" ||
    (item.ownerId != null && user.id != null && String(item.ownerId) === String(user.id))
  ) {
    return true;
  }
  if (SUPABASE_ENABLED) {
    return appClaimedItemIdsCache?.has(String(item.id)) || false;
  }
  return getClaims().some(
    (claim) =>
      claim.status === "Approved" &&
      String(claim.claimantId) === String(user.id) &&
      String(claim.itemId) === String(item.id)
  );
}

function setAppItems(items) {
  appItemsCache = Array.isArray(items) ? items : [];
  writeStorage(STORAGE_KEYS.items, appItemsCache);
}

function setAppClaims(claims) {
  appClaimsCache = Array.isArray(claims) ? claims : [];
  writeStorage(STORAGE_KEYS.claims, appClaimsCache);
}

function setAppAdminClaims(claims) {
  appAdminClaimsCache = Array.isArray(claims) ? claims : [];
  writeStorage(STORAGE_KEYS.adminClaims, appAdminClaimsCache);
}

function safeImageSrc(src, fallback = "assets/images/item-placeholder.svg") {
  if (!src || typeof src !== "string") return fallback;
  const trimmed = src.trim();
  if (
    trimmed.startsWith("assets/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
  return fallback;
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    // Avoid keeping stale cached items/claims when base64 payloads exceed localStorage quota.
    if (key === STORAGE_KEYS.items || key === STORAGE_KEYS.claims || key === STORAGE_KEYS.adminClaims) {
      try {
        localStorage.removeItem(key);
      } catch {
        // Ignore storage errors in private browsing
      }
    }
    return false;
  }
}

function ensureAppData() {
  if (!SUPABASE_ENABLED) {
    const seededItemIds = new Set(["8840", "8841", "8842", "8843", "8844", "8845", "8846", "8847"]);
    const seededClaimIds = new Set(["CLM-281", "CLM-298", "CLM-309", "CLM-311", "CLM-312"]);
    const removeSeededRecords = (key, seededIds) => {
      const records = readStorage(key, []);
      if (Array.isArray(records)) {
        writeStorage(key, records.filter((record) => !seededIds.has(String(record?.id))));
      }
    };

    removeSeededRecords(STORAGE_KEYS.items, seededItemIds);
    removeSeededRecords(STORAGE_KEYS.claims, seededClaimIds);
    removeSeededRecords(STORAGE_KEYS.adminClaims, seededClaimIds);

    const savedIds = readStorage(STORAGE_KEYS.savedIds, []);
    if (Array.isArray(savedIds)) {
      writeStorage(
        STORAGE_KEYS.savedIds,
        savedIds.filter((id) => !seededItemIds.has(String(id)))
      );
    }

    const storedUser = readStorage(STORAGE_KEYS.user, null);
    const registeredUsers = readStorage(STORAGE_KEYS.usersList, []);
    const hasMatchingLocalAccount =
      Array.isArray(registeredUsers) &&
      registeredUsers.some(
        (user) =>
          String(user.id) === String(storedUser?.id) &&
          user.email?.toLowerCase() === storedUser?.email?.toLowerCase()
      );
    if (
      String(storedUser?.id) === "202451635" &&
      !storedUser?.authId &&
      !hasMatchingLocalAccount
    ) {
      try {
        localStorage.removeItem(STORAGE_KEYS.user);
      } catch (error) {
        console.warn("Could not remove the legacy local account from storage.", error);
      }
    }

    try {
      localStorage.removeItem(STORAGE_KEYS.flagged);
      localStorage.removeItem(STORAGE_KEYS.stats);
    } catch (error) {
      console.warn("Could not remove legacy local dashboard data from storage.", error);
    }
  }

  if (SUPABASE_ENABLED) {
    const supabaseDefaults = [
      [STORAGE_KEYS.savedIds, []],
      [STORAGE_KEYS.prefs, { matchAlerts: true, claimUpdates: true, emailDigest: false }]
    ];
    supabaseDefaults.forEach(([key, val]) => {
      if (!readStorage(key, null)) writeStorage(key, val);
    });
    return;
  }
  const defaults = [
    [STORAGE_KEYS.items, []],
    [STORAGE_KEYS.claims, []],
    [STORAGE_KEYS.adminClaims, []],
    [STORAGE_KEYS.savedIds, []],
    [STORAGE_KEYS.prefs, { matchAlerts: true, claimUpdates: true, emailDigest: false }]
  ];
  defaults.forEach(([key, val]) => {
    if (!readStorage(key, null)) writeStorage(key, val);
  });
}

function getCurrentUser() {
  return readStorage(STORAGE_KEYS.user, {
    id: "",
    name: "Guest",
    email: "",
    department: "",
    role: "Guest",
    avatar: "assets/images/avatar-placeholder.svg"
  });
}

function getItems() {
  if (appItemsCache !== null) return appItemsCache;
  if (typeof SUPABASE_ENABLED !== "undefined" && SUPABASE_ENABLED) {
    return readStorage(STORAGE_KEYS.items, []);
  }
  ensureAppData();
  return readStorage(STORAGE_KEYS.items, []);
}

function getClaims() {
  if (appClaimsCache !== null) return appClaimsCache;
  if (typeof SUPABASE_ENABLED !== "undefined" && SUPABASE_ENABLED) {
    return readStorage(STORAGE_KEYS.claims, []);
  }
  ensureAppData();
  return readStorage(STORAGE_KEYS.claims, []);
}

function getAdminClaims() {
  if (appAdminClaimsCache !== null) return appAdminClaimsCache;
  if (typeof SUPABASE_ENABLED !== "undefined" && SUPABASE_ENABLED) {
    return readStorage(STORAGE_KEYS.adminClaims, []);
  }
  ensureAppData();
  return readStorage(STORAGE_KEYS.adminClaims, []);
}

async function saveItems(items) {
  const previousItems = getItems();
  const user = getCurrentUser();
  const nextItems = SUPABASE_ENABLED
    ? items.map((item) =>
        !item.authOwnerId && item.ownerId === user.id && user.authId
          ? { ...item, authOwnerId: user.authId }
          : item
      )
    : items;
  setAppItems(nextItems);
  if (SUPABASE_ENABLED) {
    try {
      await saveRemoteItemChanges(previousItems, nextItems);
    } catch (error) {
      setAppItems(previousItems);
      reportSupabaseError(error, "save item changes");
      throw error;
    }
  }
  return nextItems;
}

function getSavedIds() {
  ensureAppData();
  return readStorage(STORAGE_KEYS.savedIds, []);
}

function toggleBookmark(itemId) {
  const saved = getSavedIds();
  const exists = saved.includes(itemId);
  const updated = exists ? saved.filter((id) => id !== itemId) : [...saved, itemId];
  writeStorage(STORAGE_KEYS.savedIds, updated);
  showToast(exists ? "Removed from Saved Items" : "Saved to your profile");
  return !exists;
}

function showToast(message) {
  let toast = document.getElementById("appToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "appToast";
    toast.className = "toast hidden";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.add("hidden"), 2400);
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text == null ? "" : String(text);
  return div.innerHTML;
}

function createItemCardHTML(item, savedIds) {
  const isSaved = savedIds.includes(item.id);
  const statusClass = item.status === "resolved" ? "badge-resolved" : item.status === "found" ? "badge-found" : "badge-lost";
  const dotClass = item.status === "found" ? "dot-found" : "dot-lost";
  const imgSrc = safeImageSrc(item.image);

  return `
    <article class="item-card" data-id="${escapeHtml(item.id)}">
      <a href="item-details.html?id=${encodeURIComponent(item.id)}" class="item-card-media">
        <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/images/item-placeholder.svg';">
        <div class="item-card-badges">
          <span class="badge ${statusClass}">
            <span class="status-dot ${dotClass}"></span>
            ${escapeHtml(String(item.status || "lost").toUpperCase())}
          </span>
          <span class="tag-pill">${escapeHtml(item.tag || item.category)}</span>
        </div>
      </a>
      <div class="item-card-body">
        <a href="item-details.html?id=${encodeURIComponent(item.id)}">
          <h3 class="item-card-title">${escapeHtml(item.title)}</h3>
        </a>
        <div class="item-card-loc">
          ${iconSvg("pin", "svg-icon-sm")}
          <span>${escapeHtml(item.location)}</span>
        </div>
        <div class="item-card-footer">
          <span>${escapeHtml(item.dateText)}</span>
          <button type="button" class="bookmark-btn ${isSaved ? "saved" : ""}" data-bookmark="${escapeHtml(item.id)}" aria-label="Bookmark item">
            ${iconSvg(isSaved ? "bookmarkFilled" : "bookmark", "svg-icon-sm")}
          </button>
        </div>
      </div>
    </article>
  `;
}

function getUserAvatar(user) {
  return user.avatar || "assets/images/avatar-placeholder.svg";
}

function updateHeaderAvatars() {
  const user = getCurrentUser();
  document.querySelectorAll("[data-user-avatar]").forEach((img) => {
    img.src = getUserAvatar(user);
    img.alt = user.name || "Student Profile";
  });
}

function initHeaderWidgets() {
  updateHeaderAvatars();
  const notifBtn = document.getElementById("notifBtn");
  const notifPanel = document.getElementById("notifPanel");
  if (notifBtn && notifPanel) {
    notifPanel.innerHTML = `
      <div class="notif-header">
        <span>Campus Alerts</span>
      </div>
      <div class="empty-state"><p>No notifications yet.</p></div>
    `;
    notifBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      notifPanel.classList.toggle("hidden");
    });

    document.addEventListener("click", (e) => {
      if (!notifPanel.contains(e.target) && !notifBtn.contains(e.target)) {
        notifPanel.classList.add("hidden");
      }
    });

  }

  document.querySelectorAll("[data-go-back]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = btn.getAttribute("data-fallback") || "home.html";
      }
    });
  });
}

document.addEventListener("app:user-ready", updateHeaderAvatars);

document.addEventListener("DOMContentLoaded", async () => {
  ensureAppData();
  hydrateIcons();
  initHeaderWidgets();
  await initializeSupabaseData();
  updateHeaderAvatars();
  document.dispatchEvent(new Event("app:data-ready"));
});
