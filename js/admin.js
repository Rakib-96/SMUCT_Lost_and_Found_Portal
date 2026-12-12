/* Admin Dashboard interactions */

function getAdminStats() {
  return readStorage(STORAGE_KEYS.stats, {
    activePosts: 142,
    pendingClaims: 8,
    resolvedItems: 389,
    registeredUsers: 2450
  });
}

function renderAdminStats() {
  const stats = getAdminStats();
  document.getElementById("adminActivePosts").textContent = stats.activePosts.toLocaleString();
  document.getElementById("adminPendingClaims").textContent = stats.pendingClaims.toLocaleString();
  document.getElementById("adminResolvedItems").textContent = stats.resolvedItems.toLocaleString();
  document.getElementById("adminUsersCount").textContent = stats.registeredUsers.toLocaleString();
  document.getElementById("splitTotalLabel").textContent = `${stats.activePosts} Reported`;
}

async function updateClaimDecision(claimId, decision) {
  const adminClaims = readStorage(STORAGE_KEYS.adminClaims, INITIAL_ADMIN_CLAIMS);
  const target = adminClaims.find((c) => c.id === claimId);
  if (!target) return;
  try {
    await updateRemoteClaim(
      claimId,
      decision,
      decision === "Approved"
        ? "Approved by Admin. Collect at Student Affairs with SMUCT ID."
        : "Claim rejected after ownership verification."
    );
  } catch (error) {
    if (SUPABASE_ENABLED) {
      reportSupabaseError(error, "update claim status");
      return;
    }
  }

  const updatedAdminClaims = adminClaims.map((c) =>
    c.id === claimId ? { ...c, status: decision } : c
  );
  writeStorage(STORAGE_KEYS.adminClaims, updatedAdminClaims);

  const userClaims = readStorage(STORAGE_KEYS.claims, INITIAL_CLAIMS).map((c) => {
    if (c.id !== claimId && c.itemId !== target.itemId) return c;
    return {
      ...c,
      status: decision,
      adminNote:
        decision === "Approved"
          ? "Approved by Admin. Collect at Student Affairs with SMUCT ID."
          : "Claim rejected after ownership verification."
    };
  });
  writeStorage(STORAGE_KEYS.claims, userClaims);

  const stats = getAdminStats();
  stats.pendingClaims = Math.max(0, stats.pendingClaims - 1);
  if (decision === "Approved") {
    stats.resolvedItems += 1;
    stats.activePosts = Math.max(0, stats.activePosts - 1);
  }
  writeStorage(STORAGE_KEYS.stats, stats);

  renderAdminStats();
  renderClaimApprovals();
  renderAdminAllClaims();
  showToast(`Claim ${claimId} ${decision.toLowerCase()}`);
}

function renderClaimApprovals() {
  const container = document.getElementById("claimApprovalsList");
  if (!container) return;

  const claims = readStorage(STORAGE_KEYS.adminClaims, INITIAL_ADMIN_CLAIMS);
  const pending = claims.filter((c) => c.status === "Pending");

  if (pending.length === 0) {
    container.innerHTML = `<div class="empty-state"><h3>All caught up!</h3><p>No pending ownership claims in queue.</p></div>`;
    return;
  }

  container.innerHTML = pending
    .map(
      (claim) => `
    <article class="claim-approval-card">
      <div class="claim-approval-top">
        <img src="${claim.itemImage}" alt="${escapeHtml(claim.itemTitle)}" class="claim-thumb">
        <div class="claim-approval-info">
          <div class="claim-approval-head">
            <h3 class="claim-item-name">${escapeHtml(claim.itemTitle)}</h3>
            <span class="claim-time">${escapeHtml(claim.timeAgo)}</span>
          </div>
          <div class="claim-meta-line">${iconSvg("user", "svg-icon-sm")} ${escapeHtml(claim.claimant)}</div>
          <div class="claim-meta-line">${iconSvg("pin", "svg-icon-sm")} ${escapeHtml(claim.location)}</div>
        </div>
      </div>
      <div class="claim-btn-row">
        <button type="button" class="btn btn-primary btn-sm" data-approve-claim="${claim.id}">${iconSvg("check", "svg-icon-sm")} Approve</button>
        <button type="button" class="btn btn-outline btn-sm" data-review-claim="${claim.id}">Review</button>
      </div>
    </article>
  `
    )
    .join("");
}

function renderFlaggedList() {
  const container = document.getElementById("flaggedList");
  const countBadge = document.getElementById("flaggedCountLabel");
  if (!container) return;

  const flagged = readStorage(STORAGE_KEYS.flagged, INITIAL_FLAGGED);
  const openFlags = flagged.filter((f) => !f.resolved);
  countBadge.textContent = `${openFlags.length} New`;

  if (openFlags.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>No flagged items pending moderation.</p></div>`;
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
      <button type="button" class="btn btn-outline btn-sm" data-inspect-flag="${flag.id}">Inspect &rsaquo;</button>
    </article>
  `
    )
    .join("");
}

function renderAdminPosts() {
  const container = document.getElementById("adminPostsList");
  if (!container) return;
  const items = getItems();

  container.innerHTML = items
    .map(
      (item) => `
    <article class="claim-approval-card">
      <div class="claim-approval-top">
        <img src="${item.image}" alt="${escapeHtml(item.title)}" class="claim-thumb">
        <div class="claim-approval-info">
          <div class="claim-approval-head">
            <h3 class="claim-item-name">${escapeHtml(item.title)}</h3>
            <span class="badge ${item.status === "found" ? "badge-found" : item.status === "resolved" ? "badge-resolved" : "badge-lost"}">${escapeHtml(item.status)}</span>
          </div>
          <div class="claim-meta-line">${escapeHtml(item.category)} &bull; ${escapeHtml(item.location)}</div>
          <div class="claim-meta-line">Ref #${escapeHtml(item.id)} &bull; ${escapeHtml(item.dateText)}</div>
        </div>
      </div>
      <div class="claim-btn-row">
        <button type="button" class="btn btn-outline btn-sm" data-admin-resolve="${item.id}">
          ${item.status === "resolved" ? "Reopen" : "Mark Resolved"}
        </button>
        <button type="button" class="btn btn-danger btn-sm" data-admin-delete="${item.id}">Remove Post</button>
      </div>
    </article>
  `
    )
    .join("");
}

function renderAdminAllClaims() {
  const container = document.getElementById("adminAllClaimsList");
  if (!container) return;
  const claims = readStorage(STORAGE_KEYS.adminClaims, INITIAL_ADMIN_CLAIMS);

  container.innerHTML = claims
    .map(
      (c) => `
    <article class="claim-approval-card">
      <div class="claim-approval-top">
        <img src="${c.itemImage}" alt="${escapeHtml(c.itemTitle)}" class="claim-thumb">
        <div class="claim-approval-info">
          <div class="claim-approval-head">
            <h3 class="claim-item-name">${escapeHtml(c.itemTitle)}</h3>
            <span class="badge ${c.status === "Approved" ? "badge-approved" : c.status === "Rejected" ? "badge-rejected" : "badge-pending"}">${escapeHtml(c.status)}</span>
          </div>
          <div class="claim-meta-line">${escapeHtml(c.claimant)} &bull; ${escapeHtml(c.timeAgo)}</div>
          <div class="claim-meta-line">${escapeHtml(c.description)}</div>
        </div>
      </div>
      ${
        c.status === "Pending"
          ? `<div class="claim-btn-row">
              <button type="button" class="btn btn-primary btn-sm" data-approve-claim="${c.id}">${iconSvg("check", "svg-icon-sm")} Approve</button>
              <button type="button" class="btn btn-outline btn-sm" data-review-claim="${c.id}">Review</button>
            </div>`
          : ""
      }
    </article>
  `
    )
    .join("");
}

function renderAdminUsers() {
  const container = document.getElementById("adminUsersList");
  if (!container) return;
  const extraUsers = readStorage(STORAGE_KEYS.usersList, []);
  const allUsers = [...SAMPLE_USERS, ...extraUsers.map((u) => ({ name: u.name, id: u.id, dept: u.department, role: u.role, status: "Verified" }))];

  container.innerHTML = allUsers
    .map(
      (u) => `
    <article class="flagged-row">
      <div class="flagged-left">
        <div class="stat-icon indigo" aria-hidden="true">${iconSvg("user")}</div>
        <div>
          <div class="flagged-title">${escapeHtml(u.name)} (${escapeHtml(u.dept)})</div>
          <div class="flagged-meta">ID: ${escapeHtml(u.id)} &bull; ${escapeHtml(u.role)}</div>
        </div>
      </div>
      <span class="badge badge-approved">${escapeHtml(u.status)}</span>
    </article>
  `
    )
    .join("");
}

function switchAdminTab(tabName) {
  document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-admin-tab") === tabName);
  });
  document.querySelectorAll("[data-admin-panel]").forEach((panel) => {
    panel.classList.toggle("hidden", panel.getAttribute("data-admin-panel") !== tabName);
  });
}

function initAdminPage() {
  if (SUPABASE_ENABLED && getCurrentUser().role !== "Admin") {
    window.location.replace("home.html");
    return;
  }
  const modal = document.getElementById("adminModal");
  const modalTitle = document.getElementById("adminModalTitle");
  const modalBody = document.getElementById("adminModalBody");
  const closeModal = document.getElementById("closeAdminModal");

  if (closeModal) {
    closeModal.addEventListener("click", () => modal.classList.add("hidden"));
  }
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("hidden");
    });
  }

  document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchAdminTab(btn.getAttribute("data-admin-tab"));
    });
  });

  document.addEventListener("click", async (e) => {
    const approveBtn = e.target.closest("[data-approve-claim]");
    if (approveBtn) {
      updateClaimDecision(approveBtn.getAttribute("data-approve-claim"), "Approved");
      return;
    }

    const reviewBtn = e.target.closest("[data-review-claim]");
    if (reviewBtn) {
      const claimId = reviewBtn.getAttribute("data-review-claim");
      const claim = readStorage(STORAGE_KEYS.adminClaims, INITIAL_ADMIN_CLAIMS).find((c) => c.id === claimId);
      if (!claim) return;

      modalTitle.textContent = `Review ${claim.id}`;
      modalBody.innerHTML = `
        <p><strong>Item:</strong> ${escapeHtml(claim.itemTitle)}</p>
        <p><strong>Claimant:</strong> ${escapeHtml(claim.claimant)}</p>
        <p><strong>Proof Note:</strong> ${escapeHtml(claim.description)}</p>
        <img src="${claim.evidenceImage}" alt="Claim evidence" class="review-evidence-img">
        <div class="claim-btn-row">
          <button type="button" class="btn btn-primary btn-sm" id="modalApproveBtn">${iconSvg("check", "svg-icon-sm")} Approve</button>
          <button type="button" class="btn btn-danger btn-sm" id="modalRejectBtn">Reject</button>
        </div>
      `;
      modal.classList.remove("hidden");

      document.getElementById("modalApproveBtn").addEventListener("click", () => {
        modal.classList.add("hidden");
        updateClaimDecision(claim.id, "Approved");
      });
      document.getElementById("modalRejectBtn").addEventListener("click", () => {
        modal.classList.add("hidden");
        updateClaimDecision(claim.id, "Rejected");
      });
      return;
    }

    const inspectBtn = e.target.closest("[data-inspect-flag]");
    if (inspectBtn) {
      const flagId = inspectBtn.getAttribute("data-inspect-flag");
      const flagged = readStorage(STORAGE_KEYS.flagged, INITIAL_FLAGGED);
      const flag = flagged.find((f) => f.id === flagId);
      if (!flag) return;

      modalTitle.textContent = "Inspect Moderation Flag";
      modalBody.innerHTML = `
        <p><strong>${escapeHtml(flag.title)}</strong></p>
        <p class="callout-sub">${escapeHtml(flag.meta)}</p>
        <p>${escapeHtml(flag.reason)}</p>
        <div class="claim-btn-row mt-12">
          <button type="button" class="btn btn-outline btn-sm" id="dismissFlagBtn">Dismiss Flag</button>
          <button type="button" class="btn btn-danger btn-sm" id="resolveFlagBtn">Remove ${escapeHtml(flag.actionTarget)}</button>
        </div>
      `;
      modal.classList.remove("hidden");

      function closeAndResolveFlag(msg) {
        const updated = flagged.map((f) => (f.id === flagId ? { ...f, resolved: true } : f));
        writeStorage(STORAGE_KEYS.flagged, updated);
        modal.classList.add("hidden");
        renderFlaggedList();
        showToast(msg);
      }

      document.getElementById("dismissFlagBtn").addEventListener("click", () => closeAndResolveFlag("Flag dismissed"));
      document.getElementById("resolveFlagBtn").addEventListener("click", () => closeAndResolveFlag(`${flag.actionTarget} moderated`));
      return;
    }

    const resolvePostBtn = e.target.closest("[data-admin-resolve]");
    if (resolvePostBtn) {
      const id = resolvePostBtn.getAttribute("data-admin-resolve");
      const updated = getItems().map((item) =>
        item.id === id ? { ...item, status: item.status === "resolved" ? "found" : "resolved" } : item
      );
      try {
        await saveItems(updated);
      } catch {
        return;
      }
      renderAdminPosts();
      showToast("Post status updated");
      return;
    }

    const deletePostBtn = e.target.closest("[data-admin-delete]");
    if (deletePostBtn) {
      const id = deletePostBtn.getAttribute("data-admin-delete");
      try {
        await saveItems(getItems().filter((item) => item.id !== id));
      } catch {
        return;
      }
      const stats = getAdminStats();
      stats.activePosts = Math.max(0, stats.activePosts - 1);
      writeStorage(STORAGE_KEYS.stats, stats);
      renderAdminStats();
      renderAdminPosts();
      showToast("Post removed by Admin");
    }
  });

  renderAdminStats();
  renderClaimApprovals();
  renderFlaggedList();
  renderAdminPosts();
  renderAdminAllClaims();
  renderAdminUsers();
}

document.addEventListener("app:data-ready", initAdminPage);
