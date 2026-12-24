/* Admin Dashboard & Quality Management */

const adminState = {
  items: [],
  claims: [],
  users: [],
  verifiedAdmin: null,
  postSearch: "",
  postStatus: "all",
  claimSearch: "",
  claimStatus: "all",
  userSearch: "",
  userRole: "all",
  isBusy: false
};

function safeImageSrc(src, fallback = "assets/images/avatar-placeholder.svg") {
  if (!src || typeof src !== "string") return fallback;
  const trimmed = src.trim();
  if (
    trimmed.startsWith("assets/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("data:image/")
  ) {
    return trimmed;
  }
  return fallback;
}

function formatAdminDate(value) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function getRoleBadgeClass(role) {
  if (role === "Admin") return "badge-role-admin";
  if (role === "Staff") return "badge-role-staff";
  return "badge-role-student";
}

function getStatusBadgeClass(status) {
  if (status === "found") return "badge-found";
  if (status === "resolved") return "badge-resolved";
  return "badge-lost";
}

function getClaimBadgeClass(status) {
  if (status === "Approved") return "badge-approved";
  if (status === "Rejected") return "badge-rejected";
  return "badge-pending";
}

function getItemApprovalStatus(item) {
  return item?.approvalStatus || "Approved";
}

/* ---------- Auth & Role Protection ---------- */

async function verifyAdminAccess() {
  if (!SUPABASE_ENABLED) return null;

  const profile = await verifyAdminRole();
  if (!profile) {
    localStorage.removeItem(STORAGE_KEYS.user);
    window.location.replace("admin-login.html?reason=auth");
    return false;
  }
  if (profile.role !== "Admin") {
    writeStorage(STORAGE_KEYS.user, profile);
    window.location.replace("home.html");
    return false;
  }

  adminState.verifiedAdmin = profile;
  writeStorage(STORAGE_KEYS.user, profile);
  return true;
}

async function ensureAdminAuthorized() {
  if (!SUPABASE_ENABLED) return true;
  try {
    const profile = await verifyAdminRole();
    if (!profile || profile.role !== "Admin") {
      showToast("Administrator access required.");
      window.location.replace(profile ? "home.html" : "admin-login.html?reason=auth");
      return false;
    }
    adminState.verifiedAdmin = profile;
    return true;
  } catch (error) {
    reportSupabaseError(error, "verify administrator permissions");
    return false;
  }
}

/* ---------- Data Loading ---------- */

function getDemoUsersList() {
  const extraUsers = readStorage(STORAGE_KEYS.usersList, []);
  return [
    ...SAMPLE_USERS.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email || `${u.id.toLowerCase()}@smuct.ac.bd`,
      department: u.dept,
      role: u.role,
      status: u.status || "Demo",
      avatar: "assets/images/avatar-placeholder.svg",
      createdAt: null
    })),
    ...extraUsers.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email || "",
      department: u.department,
      role: u.role || "Student",
      status: "Demo",
      avatar: u.avatar || "assets/images/avatar-placeholder.svg",
      createdAt: null
    }))
  ];
}

async function loadAdminData() {
  if (SUPABASE_ENABLED) {
    const [items, claims, profiles] = await Promise.all([
      loadRemoteItems(),
      loadRemoteClaims(),
      loadRemoteProfiles()
    ]);
    adminState.items = items || [];
    adminState.claims = claims || [];
    adminState.users = profiles || [];
    if (typeof setAppItems === "function") setAppItems(adminState.items);
    else writeStorage(STORAGE_KEYS.items, adminState.items);
    if (typeof setAppAdminClaims === "function") setAppAdminClaims(adminState.claims);
    else writeStorage(STORAGE_KEYS.adminClaims, adminState.claims);
    return;
  }

  adminState.items = getItems();
  adminState.claims = readStorage(STORAGE_KEYS.adminClaims, INITIAL_ADMIN_CLAIMS);
  adminState.users = getDemoUsersList();
}

function updateConsoleHeader() {
  const identityEl = document.getElementById("adminIdentityLabel");
  const sourceBadge = document.getElementById("dataSourceBadge");

  if (SUPABASE_ENABLED && adminState.verifiedAdmin) {
    if (identityEl) {
      identityEl.textContent = `Signed in as ${adminState.verifiedAdmin.name} (${adminState.verifiedAdmin.email})`;
    }
    if (sourceBadge) {
      sourceBadge.textContent = "Live Database";
      sourceBadge.className = "source-badge live";
    }
  } else {
    if (identityEl) {
      identityEl.textContent = "Offline preview using local sample records";
    }
    if (sourceBadge) {
      sourceBadge.textContent = "Demo Data";
      sourceBadge.className = "source-badge demo";
    }
  }
}

/* ---------- Statistics & Monitoring ---------- */

function computeAdminStats() {
  const activePosts = adminState.items.filter(
    (item) => getItemApprovalStatus(item) === "Approved" && item.status !== "resolved"
  ).length;
  const pendingPosts = adminState.items.filter(
    (item) => getItemApprovalStatus(item) === "Pending"
  ).length;
  const pendingClaims = adminState.claims.filter((claim) => claim.status === "Pending").length;
  const resolvedItems = adminState.items.filter((item) => item.status === "resolved").length;
  const registeredUsers = adminState.users.length;

  return {
    activePosts,
    pendingPosts,
    pendingClaims,
    resolvedItems,
    registeredUsers
  };
}

function renderAdminStats() {
  const stats = computeAdminStats();
  writeStorage(STORAGE_KEYS.stats, stats);

  document.getElementById("adminActivePosts").textContent = stats.activePosts.toLocaleString();
  document.getElementById("adminPendingClaims").textContent = stats.pendingClaims.toLocaleString();
  document.getElementById("adminResolvedItems").textContent = stats.resolvedItems.toLocaleString();
  document.getElementById("adminUsersCount").textContent = stats.registeredUsers.toLocaleString();
  document.getElementById("splitTotalLabel").textContent = `${adminState.items.length} Reported`;

  const pendingPostsBadge = document.getElementById("pendingPostsBadge");
  if (pendingPostsBadge) pendingPostsBadge.textContent = `${stats.pendingPosts} Pending`;

  const pendingBadge = document.getElementById("pendingClaimsBadge");
  if (pendingBadge) pendingBadge.textContent = `${stats.pendingClaims} Pending`;

  renderCategorySplit();
}

function renderCategorySplit() {
  const barEl = document.getElementById("splitBar");
  const legendEl = document.getElementById("splitLegend");
  if (!barEl || !legendEl) return;

  const total = adminState.items.length;
  const buckets = [
    { key: "Electronics", label: "Electronics", segClass: "seg-electronics", swatchClass: "swatch-electronics", count: 0 },
    { key: "Cards & IDs", label: "Cards & IDs", segClass: "seg-cards", swatchClass: "swatch-cards", count: 0 },
    { key: "Keys", label: "Keys", segClass: "seg-keys", swatchClass: "swatch-keys", count: 0 },
    { key: "Bags", label: "Bags", segClass: "seg-bags", swatchClass: "swatch-bags", count: 0 },
    { key: "Other", label: "Other", segClass: "seg-other", swatchClass: "swatch-other", count: 0 }
  ];

  adminState.items.forEach((item) => {
    const match = buckets.find((b) => b.key === item.category);
    if (match) match.count += 1;
    else buckets[4].count += 1;
  });

  if (total === 0) {
    barEl.innerHTML = "";
    legendEl.innerHTML = `<div class="flagged-meta">No reported items yet to calculate category distribution.</div>`;
    return;
  }

  barEl.innerHTML = buckets
    .filter((b) => b.count > 0)
    .map((b) => `<div class="${b.segClass}" style="width: ${((b.count / total) * 100).toFixed(2)}%" title="${escapeHtml(b.label)}: ${b.count}"></div>`)
    .join("");

  legendEl.innerHTML = buckets
    .map((b) => {
      const pct = Math.round((b.count / total) * 100);
      return `
        <div class="legend-item">
          <span class="legend-left"><span class="legend-swatch ${b.swatchClass}"></span> ${escapeHtml(b.label)}</span>
          <strong>${pct}% (${b.count})</strong>
        </div>
      `;
    })
    .join("");
}

/* ---------- Claim Approvals & Decisions ---------- */

function buildDefaultClaimNote(decision) {
  return decision === "Approved"
    ? "Approved by Admin. Collect at Student Affairs with SMUCT ID."
    : "Claim rejected after ownership verification.";
}

async function updateClaimDecision(claimId, decision, customNote = "", resolveLinkedItem = false) {
  if (adminState.isBusy) return;
  const target = adminState.claims.find((c) => c.id === claimId);
  if (!target) return;

  if (SUPABASE_ENABLED) {
    const allowed = await ensureAdminAuthorized();
    if (!allowed) return;
  }

  const finalNote = customNote.trim() || buildDefaultClaimNote(decision);
  adminState.isBusy = true;

  try {
    if (SUPABASE_ENABLED) {
      await updateRemoteClaim(claimId, decision, finalNote);
    }

    let linkedItemResolved = false;
    if (decision === "Approved" && resolveLinkedItem && target.itemId) {
      const linkedItem = adminState.items.find((i) => String(i.id) === String(target.itemId));
      if (linkedItem && linkedItem.status !== "resolved") {
        if (SUPABASE_ENABLED) {
          await updateRemoteItemStatus(linkedItem.id, "resolved");
        }
        adminState.items = adminState.items.map((item) =>
          String(item.id) === String(linkedItem.id) ? { ...item, status: "resolved" } : item
        );
        writeStorage(STORAGE_KEYS.items, adminState.items);
        linkedItemResolved = true;
      }
    }

    adminState.claims = adminState.claims.map((c) =>
      c.id === claimId ? { ...c, status: decision, adminNote: finalNote } : c
    );
    writeStorage(STORAGE_KEYS.adminClaims, adminState.claims);

    const userClaims = readStorage(STORAGE_KEYS.claims, []).map((c) =>
      c.id === claimId ? { ...c, status: decision, adminNote: finalNote } : c
    );
    writeStorage(STORAGE_KEYS.claims, userClaims);

    renderAllAdminSections();
    showToast(
      linkedItemResolved
        ? `Claim ${claimId} approved and linked item marked resolved`
        : `Claim ${claimId} ${decision.toLowerCase()}`
    );
  } catch (error) {
    if (SUPABASE_ENABLED) {
      reportSupabaseError(error, "update claim status");
    } else {
      showToast("Could not update claim status.");
    }
  } finally {
    adminState.isBusy = false;
  }
}

function renderClaimApprovals() {
  const container = document.getElementById("claimApprovalsList");
  if (!container) return;

  const pending = adminState.claims.filter((c) => c.status === "Pending");

  if (pending.length === 0) {
    container.innerHTML = `<div class="empty-state"><h3>All caught up!</h3><p>No pending ownership claims in queue.</p></div>`;
    return;
  }

  container.innerHTML = pending
    .map(
      (claim) => `
    <article class="claim-approval-card">
      <div class="claim-approval-top">
        <img src="${escapeHtml(safeImageSrc(claim.itemImage, "assets/images/airpods-pro.jpg"))}" alt="${escapeHtml(claim.itemTitle)}" class="claim-thumb">
        <div class="claim-approval-info">
          <div class="claim-approval-head">
            <h3 class="claim-item-name">${escapeHtml(claim.itemTitle)}</h3>
            <span class="claim-time">${escapeHtml(claim.timeAgo || claim.submittedAt || "")}</span>
          </div>
          <div class="claim-meta-line">${iconSvg("user", "svg-icon-sm")} ${escapeHtml(claim.claimant || claim.claimantName || "Unknown")}</div>
          <div class="claim-meta-line">${iconSvg("pin", "svg-icon-sm")} ${escapeHtml(claim.location || "Unknown location")}</div>
        </div>
      </div>
      <div class="claim-btn-row-3">
        <button type="button" class="btn btn-primary btn-sm" data-approve-claim="${escapeHtml(claim.id)}">${iconSvg("check", "svg-icon-sm")} Approve</button>
        <button type="button" class="btn btn-outline btn-sm" data-review-claim="${escapeHtml(claim.id)}">Review</button>
        <button type="button" class="btn btn-danger btn-sm" data-reject-claim="${escapeHtml(claim.id)}">Reject</button>
      </div>
    </article>
  `
    )
    .join("");
}

function renderAdminAllClaims() {
  const container = document.getElementById("adminAllClaimsList");
  const countEl = document.getElementById("adminClaimsCount");
  if (!container) return;

  const query = adminState.claimSearch.toLowerCase();
  const filtered = adminState.claims.filter((c) => {
    const matchesStatus = adminState.claimStatus === "all" || c.status === adminState.claimStatus;
    if (!matchesStatus) return false;
    if (!query) return true;
    const haystack = [
      c.id,
      c.itemId,
      c.itemTitle,
      c.claimant,
      c.claimantName,
      c.claimantId,
      c.department,
      c.description
    ].join(" ").toLowerCase();
    return haystack.includes(query);
  });

  if (countEl) {
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "Claim" : "Claims"}`;
  }

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state"><h3>No matching claims</h3><p>${adminState.claims.length === 0 ? "No ownership claims have been submitted yet." : "Try clearing your search or status filter."}</p></div>`;
    return;
  }

  container.innerHTML = filtered
    .map(
      (c) => `
    <article class="claim-approval-card">
      <div class="claim-approval-top">
        <img src="${escapeHtml(safeImageSrc(c.itemImage, "assets/images/airpods-pro.jpg"))}" alt="${escapeHtml(c.itemTitle)}" class="claim-thumb">
        <div class="claim-approval-info">
          <div class="claim-approval-head">
            <h3 class="claim-item-name">${escapeHtml(c.itemTitle)}</h3>
            <span class="badge ${getClaimBadgeClass(c.status)}">${escapeHtml(c.status)}</span>
          </div>
          <div class="claim-meta-line">${escapeHtml(c.claimant || c.claimantName || "Unknown")} &bull; ${escapeHtml(c.timeAgo || c.submittedAt || "")}</div>
          <div class="claim-meta-line">Claim ${escapeHtml(c.id)} &bull; Ref #${escapeHtml(c.itemId)}</div>
          <div class="claim-meta-line">${escapeHtml(c.description)}</div>
        </div>
      </div>
      ${
        c.status === "Pending"
          ? `<div class="claim-btn-row-3">
              <button type="button" class="btn btn-primary btn-sm" data-approve-claim="${escapeHtml(c.id)}">${iconSvg("check", "svg-icon-sm")} Approve</button>
              <button type="button" class="btn btn-outline btn-sm" data-review-claim="${escapeHtml(c.id)}">Review</button>
              <button type="button" class="btn btn-danger btn-sm" data-reject-claim="${escapeHtml(c.id)}">Reject</button>
            </div>`
          : `<div class="claim-btn-row">
              <button type="button" class="btn btn-outline btn-sm" data-review-claim="${escapeHtml(c.id)}">View Details</button>
              <span class="claim-meta-line">${escapeHtml(c.adminNote || "Decision recorded.")}</span>
            </div>`
      }
    </article>
  `
    )
    .join("");
}

/* ---------- Moderation Information ---------- */

function buildLiveModerationItems() {
  const alerts = [];
  const pendingClaims = adminState.claims.filter((c) => c.status === "Pending");

  const claimsByItem = new Map();
  pendingClaims.forEach((claim) => {
    const key = String(claim.itemId);
    if (!claimsByItem.has(key)) claimsByItem.set(key, []);
    claimsByItem.get(key).push(claim);
  });

  claimsByItem.forEach((group, itemId) => {
    if (group.length > 1) {
      alerts.push({
        type: "multiple_claims",
        targetId: itemId,
        title: `Multiple Pending Claims on #${itemId}`,
        meta: `${group.length} pending claims for "${group[0].itemTitle}"`,
        actionLabel: "Review Post",
        actionAttr: `data-view-post="${escapeHtml(itemId)}"`
      });
    }
  });

  pendingClaims.forEach((claim) => {
    if (!claim.evidenceImage) {
      alerts.push({
        type: "missing_evidence",
        targetId: claim.id,
        title: "Pending Claim Without Evidence Image",
        meta: `Claim ${claim.id} • ${claim.itemTitle} • By ${claim.claimant || claim.claimantName}`,
        actionLabel: "Review Claim",
        actionAttr: `data-review-claim="${escapeHtml(claim.id)}"`
      });
    }
  });

  adminState.items.forEach((item) => {
    if (item.status !== "resolved" && (!item.description || item.description.trim().length < 15)) {
      alerts.push({
        type: "short_desc",
        targetId: item.id,
        title: "Post Has Brief Description",
        meta: `Post #${item.id} • ${item.title} • ${item.location}`,
        actionLabel: "Inspect Post",
        actionAttr: `data-view-post="${escapeHtml(item.id)}"`
      });
    }
  });

  return alerts;
}

function renderFlaggedList() {
  const container = document.getElementById("flaggedList");
  const countBadge = document.getElementById("flaggedCountLabel");
  const noteEl = document.getElementById("moderationSourceNote");
  if (!container) return;

  if (SUPABASE_ENABLED) {
    const alerts = buildLiveModerationItems();
    if (countBadge) countBadge.textContent = `${alerts.length} Active`;
    if (noteEl) {
      noteEl.classList.remove("hidden");
      noteEl.textContent = "Derived live from Supabase items and claims (the database schema does not include a separate flagged-reports table).";
    }

    if (alerts.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>No live moderation alerts found in active posts or claims.</p></div>`;
      return;
    }

    container.innerHTML = alerts
      .map(
        (alert) => `
      <article class="flagged-row">
        <div class="flagged-left">
          <div class="flagged-icon" aria-hidden="true">${iconSvg("alert")}</div>
          <div>
            <div class="flagged-title">${escapeHtml(alert.title)}</div>
            <div class="flagged-meta">${escapeHtml(alert.meta)}</div>
          </div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" ${alert.actionAttr}>${escapeHtml(alert.actionLabel)} &rsaquo;</button>
      </article>
    `
      )
      .join("");
    return;
  }

  const flagged = readStorage(STORAGE_KEYS.flagged, INITIAL_FLAGGED);
  const openFlags = flagged.filter((f) => !f.resolved);
  if (countBadge) countBadge.textContent = `${openFlags.length} Demo`;
  if (noteEl) {
    noteEl.classList.remove("hidden");
    noteEl.textContent = "Showing offline demo moderation flags stored in browser localStorage.";
  }

  if (openFlags.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>No demo flagged items pending moderation.</p></div>`;
    return;
  }

  container.innerHTML = openFlags
    .map(
      (flag) => `
    <article class="flagged-row">
      <div class="flagged-left">
        <div class="flagged-icon" aria-hidden="true">${iconSvg("alert")}</div>
        <div>
          <div class="flagged-title">${escapeHtml(flag.title)}</div>
          <div class="flagged-meta">${escapeHtml(flag.meta)}</div>
        </div>
      </div>
      <button type="button" class="btn btn-outline btn-sm" data-inspect-flag="${escapeHtml(flag.id)}">Inspect &rsaquo;</button>
    </article>
  `
    )
    .join("");
}

/* ---------- Post Approvals & Moderation ---------- */

function buildDefaultPostApprovalNote(decision) {
  return decision === "Approved"
    ? "Approved by Admin. Now visible on the public campus feed."
    : "Post rejected during admin moderation review.";
}

async function updatePostApproval(itemId, decision, customNote = "") {
  if (adminState.isBusy) return;
  const target = adminState.items.find((i) => String(i.id) === String(itemId));
  if (!target) return;

  if (SUPABASE_ENABLED) {
    const allowed = await ensureAdminAuthorized();
    if (!allowed) return;
  }

  const finalNote = customNote.trim() || buildDefaultPostApprovalNote(decision);
  adminState.isBusy = true;

  try {
    if (SUPABASE_ENABLED) {
      await updateRemoteItemApproval(itemId, decision, finalNote);
    }

    adminState.items = adminState.items.map((item) =>
      String(item.id) === String(itemId)
        ? { ...item, approvalStatus: decision, approvalNote: finalNote }
        : item
    );
    writeStorage(STORAGE_KEYS.items, adminState.items);

    renderAllAdminSections();
    showToast(`Post #${itemId} ${decision.toLowerCase()}`);
  } catch (error) {
    if (SUPABASE_ENABLED) {
      reportSupabaseError(error, "update post approval");
    } else {
      showToast("Could not update post approval.");
    }
  } finally {
    adminState.isBusy = false;
  }
}

function renderPostApprovals() {
  const container = document.getElementById("postApprovalsList");
  if (!container) return;

  const pending = adminState.items.filter((item) => getItemApprovalStatus(item) === "Pending");

  if (pending.length === 0) {
    container.innerHTML = `<div class="empty-state"><h3>All caught up!</h3><p>No new posts waiting for admin approval.</p></div>`;
    return;
  }

  container.innerHTML = pending
    .map(
      (item) => `
    <article class="claim-approval-card">
      <div class="claim-approval-top">
        <img src="${escapeHtml(safeImageSrc(item.image, "assets/images/navy-flask.jpg"))}" alt="${escapeHtml(item.title)}" class="claim-thumb" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/images/navy-flask.jpg';">
        <div class="claim-approval-info">
          <div class="claim-approval-head">
            <h3 class="claim-item-name">${escapeHtml(item.title)}</h3>
            <span class="badge ${getStatusBadgeClass(item.status)}">${escapeHtml(item.status)}</span>
          </div>
          <div class="claim-meta-line">${iconSvg("user", "svg-icon-sm")} ${escapeHtml(item.loggedBy || item.ownerId || "Unknown")}</div>
          <div class="claim-meta-line">${iconSvg("pin", "svg-icon-sm")} ${escapeHtml(item.location || "Unknown location")} &bull; Ref #${escapeHtml(item.id)}</div>
        </div>
      </div>
      <div class="claim-btn-row-3">
        <button type="button" class="btn btn-primary btn-sm" data-approve-post="${escapeHtml(item.id)}">${iconSvg("check", "svg-icon-sm")} Approve</button>
        <button type="button" class="btn btn-outline btn-sm" data-view-post="${escapeHtml(item.id)}">Review</button>
        <button type="button" class="btn btn-danger btn-sm" data-reject-post="${escapeHtml(item.id)}">Reject</button>
      </div>
    </article>
  `
    )
    .join("");
}

function renderAdminPosts() {
  const container = document.getElementById("adminPostsList");
  const countEl = document.getElementById("adminPostsCount");
  if (!container) return;

  const query = adminState.postSearch.toLowerCase();
  const filtered = adminState.items.filter((item) => {
    const approvalStatus = getItemApprovalStatus(item);
    let matchesFilter = true;
    if (adminState.postStatus.startsWith("approval:")) {
      matchesFilter = approvalStatus === adminState.postStatus.slice("approval:".length);
    } else if (adminState.postStatus.startsWith("status:")) {
      matchesFilter = item.status === adminState.postStatus.slice("status:".length);
    }
    if (!matchesFilter) return false;
    if (!query) return true;
    const haystack = [
      item.id,
      item.title,
      item.category,
      item.location,
      item.description,
      item.ownerId,
      item.loggedBy,
      approvalStatus
    ].join(" ").toLowerCase();
    return haystack.includes(query);
  });

  if (countEl) {
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "Post" : "Posts"}`;
  }

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state"><h3>No matching posts</h3><p>${adminState.items.length === 0 ? "No lost or found items have been reported yet." : "Try clearing your search or status filter."}</p></div>`;
    return;
  }

  container.innerHTML = filtered
    .map((item) => {
      const approvalStatus = getItemApprovalStatus(item);
      const actionsHtml =
        approvalStatus === "Pending"
          ? `<div class="claim-btn-row-3">
              <button type="button" class="btn btn-primary btn-sm" data-approve-post="${escapeHtml(item.id)}">${iconSvg("check", "svg-icon-sm")} Approve</button>
              <button type="button" class="btn btn-outline btn-sm" data-view-post="${escapeHtml(item.id)}">Review</button>
              <button type="button" class="btn btn-danger btn-sm" data-reject-post="${escapeHtml(item.id)}">Reject</button>
            </div>`
          : approvalStatus === "Rejected"
          ? `<div class="claim-btn-row-3">
              <button type="button" class="btn btn-outline btn-sm" data-view-post="${escapeHtml(item.id)}">Details</button>
              <button type="button" class="btn btn-primary btn-sm" data-approve-post="${escapeHtml(item.id)}">Approve</button>
              <button type="button" class="btn btn-danger btn-sm" data-admin-delete="${escapeHtml(item.id)}">Remove</button>
            </div>`
          : `<div class="claim-btn-row-3">
              <button type="button" class="btn btn-outline btn-sm" data-view-post="${escapeHtml(item.id)}">Details</button>
              <button type="button" class="btn btn-secondary btn-sm" data-admin-resolve="${escapeHtml(item.id)}">
                ${item.status === "resolved" ? "Reopen" : "Mark Resolved"}
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-admin-delete="${escapeHtml(item.id)}">Remove</button>
            </div>`;
      return `
    <article class="claim-approval-card">
      <div class="claim-approval-top">
        <img src="${escapeHtml(safeImageSrc(item.image, "assets/images/navy-flask.jpg"))}" alt="${escapeHtml(item.title)}" class="claim-thumb" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/images/navy-flask.jpg';">
        <div class="claim-approval-info">
          <div class="claim-approval-head">
            <h3 class="claim-item-name">${escapeHtml(item.title)}</h3>
            <span class="badge ${getStatusBadgeClass(item.status)}">${escapeHtml(item.status)}</span>
          </div>
          <div class="claim-meta-line">${escapeHtml(item.category)} &bull; ${escapeHtml(item.location)}</div>
          <div class="claim-meta-line">Ref #${escapeHtml(item.id)} &bull; ${escapeHtml(item.dateText || "Date N/A")}</div>
          <div class="claim-meta-line"><span class="badge ${getClaimBadgeClass(approvalStatus)}">${escapeHtml(approvalStatus)}</span></div>
        </div>
      </div>
      ${actionsHtml}
    </article>
  `;
    })
    .join("");
}

async function changePostStatus(itemId, nextStatus) {
  if (adminState.isBusy) return;
  if (SUPABASE_ENABLED) {
    const allowed = await ensureAdminAuthorized();
    if (!allowed) return;
  }

  adminState.isBusy = true;
  try {
    if (SUPABASE_ENABLED) {
      await updateRemoteItemStatus(itemId, nextStatus);
    }
    adminState.items = adminState.items.map((item) =>
      String(item.id) === String(itemId) ? { ...item, status: nextStatus } : item
    );
    writeStorage(STORAGE_KEYS.items, adminState.items);
    renderAllAdminSections();
    showToast(`Post #${itemId} marked as ${nextStatus}`);
  } catch (error) {
    if (SUPABASE_ENABLED) {
      reportSupabaseError(error, "update post status");
    } else {
      showToast("Could not update post status.");
    }
  } finally {
    adminState.isBusy = false;
  }
}

async function removeAdminPost(itemId) {
  if (adminState.isBusy) return;
  if (SUPABASE_ENABLED) {
    const allowed = await ensureAdminAuthorized();
    if (!allowed) return;
  }

  adminState.isBusy = true;
  try {
    if (SUPABASE_ENABLED) {
      await deleteRemoteItem(itemId);
    }
    adminState.items = adminState.items.filter((item) => String(item.id) !== String(itemId));
    writeStorage(STORAGE_KEYS.items, adminState.items);
    renderAllAdminSections();
    showToast(`Post #${itemId} removed by Admin`);
  } catch (error) {
    if (SUPABASE_ENABLED) {
      reportSupabaseError(error, "remove post");
    } else {
      showToast("Could not remove post.");
    }
  } finally {
    adminState.isBusy = false;
  }
}

/* ---------- User Management (Read-Only from profiles) ---------- */

function renderAdminUsers() {
  const container = document.getElementById("adminUsersList");
  const countEl = document.getElementById("adminUsersCountLabel");
  if (!container) return;

  const query = adminState.userSearch.toLowerCase();
  const filtered = adminState.users.filter((u) => {
    const matchesRole = adminState.userRole === "all" || u.role === adminState.userRole;
    if (!matchesRole) return false;
    if (!query) return true;
    const haystack = [u.name, u.id, u.email, u.department, u.role].join(" ").toLowerCase();
    return haystack.includes(query);
  });

  if (countEl) {
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "User" : "Users"}`;
  }

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state"><h3>No matching users</h3><p>${adminState.users.length === 0 ? "No registered user profiles were returned." : "Try clearing your search or role filter."}</p></div>`;
    return;
  }

  container.innerHTML = filtered
    .map(
      (u) => `
    <article class="flagged-row user-row" data-view-user="${escapeHtml(u.id)}" tabindex="0" role="button" aria-label="View user ${escapeHtml(u.name)}">
      <div class="flagged-left">
        <div class="stat-icon indigo" aria-hidden="true">${iconSvg("user")}</div>
        <div>
          <div class="flagged-title">${escapeHtml(u.name)} (${escapeHtml(u.department || "N/A")})</div>
          <div class="flagged-meta">ID: ${escapeHtml(u.id)}${u.email ? ` &bull; ${escapeHtml(u.email)}` : ""}</div>
        </div>
      </div>
      <div class="user-badges">
        <span class="badge ${getRoleBadgeClass(u.role)}">${escapeHtml(u.role || "Student")}</span>
      </div>
    </article>
  `
    )
    .join("");
}

/* ---------- Modals ---------- */

function openAdminModal(title, bodyHtml) {
  const modal = document.getElementById("adminModal");
  const modalTitle = document.getElementById("adminModalTitle");
  const modalBody = document.getElementById("adminModalBody");
  if (!modal || !modalTitle || !modalBody) return;
  modalTitle.textContent = title;
  modalBody.innerHTML = bodyHtml;
  modal.classList.remove("hidden");
}

function closeAdminModal() {
  const modal = document.getElementById("adminModal");
  if (modal) modal.classList.add("hidden");
}

function openClaimReviewModal(claimId) {
  const claim = adminState.claims.find((c) => c.id === claimId);
  if (!claim) return;

  const isPending = claim.status === "Pending";
  const evidenceHtml = claim.evidenceImage
    ? `<img src="${escapeHtml(safeImageSrc(claim.evidenceImage))}" alt="Claim evidence" class="review-evidence-img">`
    : `<p class="modal-note-muted">No evidence image attached by claimant.</p>`;

  openAdminModal(
    `Claim ${claim.id}`,
    `
      <div class="detail-list">
        <p><strong>Item:</strong> ${escapeHtml(claim.itemTitle)} (Ref #${escapeHtml(claim.itemId)})</p>
        <p><strong>Claimant:</strong> ${escapeHtml(claim.claimant || claim.claimantName || "Unknown")}</p>
        ${claim.claimantId ? `<p><strong>Student / Staff ID:</strong> ${escapeHtml(claim.claimantId)}</p>` : ""}
        <p><strong>Location:</strong> ${escapeHtml(claim.location || "N/A")}</p>
        <p><strong>Submitted:</strong> ${escapeHtml(claim.submittedAt || claim.timeAgo || "N/A")}</p>
        <p><strong>Status:</strong> <span class="badge ${getClaimBadgeClass(claim.status)}">${escapeHtml(claim.status)}</span></p>
        <p><strong>Proof Note:</strong> ${escapeHtml(claim.description)}</p>
        ${claim.evidenceName ? `<p><strong>Evidence File:</strong> ${escapeHtml(claim.evidenceName)}</p>` : ""}
      </div>
      ${evidenceHtml}
      ${
        isPending
          ? `
            <label for="modalAdminNote" class="admin-note-label">Admin Decision Note (optional)</label>
            <textarea id="modalAdminNote" class="admin-note-input" placeholder="Add verification or pickup instructions...">${escapeHtml(claim.adminNote || "")}</textarea>
            <label class="resolve-check-row">
              <input type="checkbox" id="modalResolveItem" checked>
              <span>Also mark linked item (#${escapeHtml(claim.itemId)}) as resolved when approving</span>
            </label>
            <div class="claim-btn-row">
              <button type="button" class="btn btn-primary btn-sm" id="modalApproveBtn">${iconSvg("check", "svg-icon-sm")} Approve</button>
              <button type="button" class="btn btn-danger btn-sm" id="modalRejectBtn">Reject</button>
            </div>
          `
          : `<p class="modal-note-muted"><strong>Admin Note:</strong> ${escapeHtml(claim.adminNote || "No note recorded.")}</p>`
      }
    `
  );

  if (isPending) {
    document.getElementById("modalApproveBtn")?.addEventListener("click", async () => {
      const note = document.getElementById("modalAdminNote")?.value || "";
      const resolveItem = Boolean(document.getElementById("modalResolveItem")?.checked);
      closeAdminModal();
      await updateClaimDecision(claim.id, "Approved", note, resolveItem);
    });
    document.getElementById("modalRejectBtn")?.addEventListener("click", async () => {
      const note = document.getElementById("modalAdminNote")?.value || "";
      closeAdminModal();
      await updateClaimDecision(claim.id, "Rejected", note, false);
    });
  }
}

function openPostDetailsModal(itemId) {
  const item = adminState.items.find((i) => String(i.id) === String(itemId));
  if (!item) return;

  const isResolved = item.status === "resolved";
  const approvalStatus = getItemApprovalStatus(item);
  const isPending = approvalStatus === "Pending";
  const isRejected = approvalStatus === "Rejected";

  const moderationControls = isPending
    ? `
      <label for="modalPostNote" class="admin-note-label">Admin Review Note (optional)</label>
      <textarea id="modalPostNote" class="admin-note-input" placeholder="Add approval confirmation or reason for rejection...">${escapeHtml(item.approvalNote || "")}</textarea>
      <div class="claim-btn-row-3 mt-12">
        <button type="button" class="btn btn-primary btn-sm" id="modalApprovePostBtn">${iconSvg("check", "svg-icon-sm")} Approve Post</button>
        <button type="button" class="btn btn-danger btn-sm" id="modalRejectPostBtn">Reject Post</button>
        <button type="button" class="btn btn-outline btn-sm" id="modalRemovePostBtn">Remove</button>
      </div>
    `
    : isRejected
    ? `
      <p class="modal-note-muted"><strong>Admin Note:</strong> ${escapeHtml(item.approvalNote || "No note recorded.")}</p>
      <div class="claim-btn-row">
        <button type="button" class="btn btn-primary btn-sm" id="modalApprovePostBtn">Approve Post</button>
        <button type="button" class="btn btn-danger btn-sm" id="modalRemovePostBtn">Remove Post</button>
      </div>
    `
    : `
      ${item.approvalNote ? `<p class="modal-note-muted"><strong>Admin Note:</strong> ${escapeHtml(item.approvalNote)}</p>` : ""}
      <div class="${isResolved ? "claim-btn-row-3" : "claim-btn-row"}">
        ${
          isResolved
            ? `
              <button type="button" class="btn btn-outline btn-sm" id="modalReopenLostBtn">Reopen Lost</button>
              <button type="button" class="btn btn-outline btn-sm" id="modalReopenFoundBtn">Reopen Found</button>
            `
            : `<button type="button" class="btn btn-primary btn-sm" id="modalResolvePostBtn">Mark Resolved</button>`
        }
        <button type="button" class="btn btn-danger btn-sm" id="modalRemovePostBtn">Remove Post</button>
      </div>
    `;

  openAdminModal(
    `Post #${item.id}`,
    `
      <img src="${escapeHtml(safeImageSrc(item.image, "assets/images/navy-flask.jpg"))}" alt="${escapeHtml(item.title)}" class="detail-media-img">
      <div class="detail-list">
        <p><strong>Title:</strong> ${escapeHtml(item.title)}</p>
        <p><strong>Type / Status:</strong> <span class="badge ${getStatusBadgeClass(item.status)}">${escapeHtml(item.status)}</span></p>
        <p><strong>Approval Status:</strong> <span class="badge ${getClaimBadgeClass(approvalStatus)}">${escapeHtml(approvalStatus)}</span></p>
        <p><strong>Category:</strong> ${escapeHtml(item.category || "N/A")}</p>
        <p><strong>Location:</strong> ${escapeHtml(item.location || "N/A")}</p>
        <p><strong>Date:</strong> ${escapeHtml(item.dateText || "N/A")}</p>
        <p><strong>Reported By:</strong> ${escapeHtml(item.loggedBy || "N/A")}${item.ownerId ? ` (ID: ${escapeHtml(item.ownerId)})` : ""}</p>
        <p><strong>Held At:</strong> ${escapeHtml(item.heldAt || "N/A")}</p>
        <p><strong>Verification Level:</strong> ${escapeHtml(item.verificationLevel || "Level 1")}</p>
        <p><strong>Description:</strong> ${escapeHtml(item.description || "")}</p>
      </div>
      ${moderationControls}
    `
  );

  document.getElementById("modalApprovePostBtn")?.addEventListener("click", async () => {
    const note = document.getElementById("modalPostNote")?.value || "";
    closeAdminModal();
    await updatePostApproval(item.id, "Approved", note);
  });
  document.getElementById("modalRejectPostBtn")?.addEventListener("click", async () => {
    const note = document.getElementById("modalPostNote")?.value || "";
    closeAdminModal();
    await updatePostApproval(item.id, "Rejected", note);
  });
  document.getElementById("modalResolvePostBtn")?.addEventListener("click", async () => {
    closeAdminModal();
    await changePostStatus(item.id, "resolved");
  });
  document.getElementById("modalReopenLostBtn")?.addEventListener("click", async () => {
    closeAdminModal();
    await changePostStatus(item.id, "lost");
  });
  document.getElementById("modalReopenFoundBtn")?.addEventListener("click", async () => {
    closeAdminModal();
    await changePostStatus(item.id, "found");
  });
  document.getElementById("modalRemovePostBtn")?.addEventListener("click", () => {
    openConfirmDeleteModal(item.id);
  });
}

function openConfirmDeleteModal(itemId) {
  const item = adminState.items.find((i) => String(i.id) === String(itemId));
  if (!item) return;

  openAdminModal(
    "Confirm Post Removal",
    `
      <p>Are you sure you want to permanently remove <strong>${escapeHtml(item.title)}</strong> (Ref #${escapeHtml(item.id)})?</p>
      <p class="modal-note-muted">This action deletes the report${SUPABASE_ENABLED ? " from Supabase" : ""} and cannot be undone.</p>
      <div class="claim-btn-row">
        <button type="button" class="btn btn-outline btn-sm" id="cancelDeleteBtn">Cancel</button>
        <button type="button" class="btn btn-danger btn-sm" id="confirmDeleteBtn">Remove Post</button>
      </div>
    `
  );

  document.getElementById("cancelDeleteBtn")?.addEventListener("click", closeAdminModal);
  document.getElementById("confirmDeleteBtn")?.addEventListener("click", async () => {
    closeAdminModal();
    await removeAdminPost(item.id);
  });
}

function openUserDetailsModal(userId) {
  const user = adminState.users.find((u) => String(u.id) === String(userId));
  if (!user) return;

  const userPostsCount = adminState.items.filter((i) => String(i.ownerId) === String(user.id)).length;
  const userClaimsCount = adminState.claims.filter((c) => String(c.claimantId) === String(user.id)).length;

  openAdminModal(
    "User Information",
    `
      <div class="detail-list">
        <p><strong>Name:</strong> ${escapeHtml(user.name)}</p>
        <p><strong>Student / Staff ID:</strong> ${escapeHtml(user.id)}</p>
        <p><strong>Email:</strong> ${escapeHtml(user.email || "Not recorded")}</p>
        <p><strong>Department:</strong> ${escapeHtml(user.department || "Not recorded")}</p>
        <p><strong>Role:</strong> <span class="badge ${getRoleBadgeClass(user.role)}">${escapeHtml(user.role || "Student")}</span></p>
        <p><strong>Registered:</strong> ${escapeHtml(formatAdminDate(user.createdAt))}</p>
        <p><strong>Reported Posts:</strong> ${userPostsCount}</p>
        <p><strong>Submitted Claims:</strong> ${userClaimsCount}</p>
      </div>
      <p class="modal-note-muted">Role changes, suspension, and account deletion are disabled in the browser for security. Manage account roles directly in Supabase.</p>
    `
  );
}

/* ---------- Tabs & Rendering ---------- */

function switchAdminTab(tabName) {
  document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
    const active = btn.getAttribute("data-admin-tab") === tabName;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });
  document.querySelectorAll("[data-admin-panel]").forEach((panel) => {
    panel.classList.toggle("hidden", panel.getAttribute("data-admin-panel") !== tabName);
  });
}

function renderAllAdminSections() {
  renderAdminStats();
  renderPostApprovals();
  renderClaimApprovals();
  renderFlaggedList();
  renderAdminPosts();
  renderAdminAllClaims();
  renderAdminUsers();
}

function bindAdminSignOut() {
  const btn = document.getElementById("adminSignOutBtn");
  if (!btn || btn.dataset.bound === "true") return;
  btn.dataset.bound = "true";
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    await performSignOut("admin-login.html");
  });
}

function bindAdminEvents() {
  const modal = document.getElementById("adminModal");
  const closeModal = document.getElementById("closeAdminModal");

  bindAdminSignOut();

  closeModal?.addEventListener("click", closeAdminModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeAdminModal();
  });

  document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchAdminTab(btn.getAttribute("data-admin-tab"));
    });
  });

  document.getElementById("adminRefreshBtn")?.addEventListener("click", async () => {
    try {
      await loadAdminData();
      renderAllAdminSections();
      showToast(SUPABASE_ENABLED ? "Live database data refreshed" : "Demo data refreshed");
    } catch (error) {
      reportSupabaseError(error, "refresh dashboard data");
    }
  });

  bindAdminSignOut();

  document.getElementById("adminPostsSearch")?.addEventListener("input", (e) => {
    adminState.postSearch = e.target.value.trim();
    renderAdminPosts();
  });
  document.getElementById("adminPostsFilter")?.addEventListener("change", (e) => {
    adminState.postStatus = e.target.value;
    renderAdminPosts();
  });

  document.getElementById("adminClaimsSearch")?.addEventListener("input", (e) => {
    adminState.claimSearch = e.target.value.trim();
    renderAdminAllClaims();
  });
  document.getElementById("adminClaimsFilter")?.addEventListener("change", (e) => {
    adminState.claimStatus = e.target.value;
    renderAdminAllClaims();
  });

  document.getElementById("adminUsersSearch")?.addEventListener("input", (e) => {
    adminState.userSearch = e.target.value.trim();
    renderAdminUsers();
  });
  document.getElementById("adminUsersRoleFilter")?.addEventListener("change", (e) => {
    adminState.userRole = e.target.value;
    renderAdminUsers();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAdminModal();
    if (e.key === "Enter" || e.key === " ") {
      const userCard = e.target.closest("[data-view-user]");
      if (userCard) {
        e.preventDefault();
        openUserDetailsModal(userCard.getAttribute("data-view-user"));
      }
    }
  });

  document.addEventListener("click", async (e) => {
    const approvePostBtn = e.target.closest("[data-approve-post]");
    if (approvePostBtn) {
      await updatePostApproval(approvePostBtn.getAttribute("data-approve-post"), "Approved");
      return;
    }

    const rejectPostBtn = e.target.closest("[data-reject-post]");
    if (rejectPostBtn) {
      await updatePostApproval(rejectPostBtn.getAttribute("data-reject-post"), "Rejected");
      return;
    }

    const approveBtn = e.target.closest("[data-approve-claim]");
    if (approveBtn) {
      await updateClaimDecision(approveBtn.getAttribute("data-approve-claim"), "Approved", "", true);
      return;
    }

    const rejectBtn = e.target.closest("[data-reject-claim]");
    if (rejectBtn) {
      await updateClaimDecision(rejectBtn.getAttribute("data-reject-claim"), "Rejected", "", false);
      return;
    }

    const reviewBtn = e.target.closest("[data-review-claim]");
    if (reviewBtn) {
      openClaimReviewModal(reviewBtn.getAttribute("data-review-claim"));
      return;
    }

    const viewPostBtn = e.target.closest("[data-view-post]");
    if (viewPostBtn) {
      openPostDetailsModal(viewPostBtn.getAttribute("data-view-post"));
      return;
    }

    const viewUserRow = e.target.closest("[data-view-user]");
    if (viewUserRow) {
      openUserDetailsModal(viewUserRow.getAttribute("data-view-user"));
      return;
    }

    const inspectBtn = e.target.closest("[data-inspect-flag]");
    if (inspectBtn && !SUPABASE_ENABLED) {
      const flagId = inspectBtn.getAttribute("data-inspect-flag");
      const flagged = readStorage(STORAGE_KEYS.flagged, INITIAL_FLAGGED);
      const flag = flagged.find((f) => f.id === flagId);
      if (!flag) return;

      openAdminModal(
        "Inspect Demo Flag",
        `
          <p><strong>${escapeHtml(flag.title)}</strong></p>
          <p class="callout-sub">${escapeHtml(flag.meta)}</p>
          <p>${escapeHtml(flag.reason)}</p>
          <div class="claim-btn-row mt-12">
            <button type="button" class="btn btn-outline btn-sm" id="dismissFlagBtn">Dismiss Flag</button>
            <button type="button" class="btn btn-danger btn-sm" id="resolveFlagBtn">Remove ${escapeHtml(flag.actionTarget)}</button>
          </div>
        `
      );

      function closeAndResolveFlag(msg) {
        const updated = flagged.map((f) => (f.id === flagId ? { ...f, resolved: true } : f));
        writeStorage(STORAGE_KEYS.flagged, updated);
        closeAdminModal();
        renderFlaggedList();
        showToast(msg);
      }

      document.getElementById("dismissFlagBtn")?.addEventListener("click", () => closeAndResolveFlag("Demo flag dismissed"));
      document.getElementById("resolveFlagBtn")?.addEventListener("click", () => closeAndResolveFlag(`${flag.actionTarget} moderated (demo)`));
      return;
    }

    const resolvePostBtn = e.target.closest("[data-admin-resolve]");
    if (resolvePostBtn) {
      const id = resolvePostBtn.getAttribute("data-admin-resolve");
      const item = adminState.items.find((i) => String(i.id) === String(id));
      if (!item) return;
      if (item.status === "resolved") {
        openPostDetailsModal(id);
      } else {
        await changePostStatus(id, "resolved");
      }
      return;
    }

    const deletePostBtn = e.target.closest("[data-admin-delete]");
    if (deletePostBtn) {
      openConfirmDeleteModal(deletePostBtn.getAttribute("data-admin-delete"));
    }
  });
}

async function initAdminPage() {
  const authGate = document.getElementById("adminAuthGate");
  const authGateMsg = document.getElementById("adminAuthGateMsg");
  const mainEl = document.getElementById("adminMain");

  if (SUPABASE_CONFIGURED && !SUPABASE_ENABLED) {
    if (authGateMsg) {
      authGateMsg.textContent = "Supabase could not load. Please check your internet connection and reload.";
    }
    return;
  }

  if (SUPABASE_ENABLED) {
    try {
      const authorized = await verifyAdminAccess();
      if (!authorized) return;
    } catch (error) {
      if (authGateMsg) {
        authGateMsg.textContent = "Could not verify administrator permissions. Please sign in again.";
      }
      reportSupabaseError(error, "verify administrator access");
      return;
    }
  }

  try {
    await loadAdminData();
  } catch (error) {
    if (authGateMsg) {
      authGateMsg.textContent = "Could not load dashboard records from Supabase. Please reload.";
    }
    reportSupabaseError(error, "load admin dashboard data");
    return;
  }

  authGate?.classList.add("hidden");
  mainEl?.classList.remove("hidden");

  updateConsoleHeader();
  bindAdminEvents();
  renderAllAdminSections();
}

document.addEventListener("DOMContentLoaded", bindAdminSignOut);
document.addEventListener("app:data-ready", initAdminPage);
