/* Profile, My Posts, and My Claims interactions */

function renderProfileIdentity(user) {
  document.getElementById("profileAvatar").src = getUserAvatar(user);
  document.getElementById("profileName").textContent = user.name;
  document.getElementById("profileDept").textContent = user.department;
  document.getElementById("profileId").textContent = `ID: ${user.id}`;
  document.getElementById("profileEmail").textContent = user.email;
  document.getElementById("profileRole").textContent = user.role || "Student";

  const adminLink = document.getElementById("adminDashboardLink");
  if (adminLink) {
    adminLink.classList.toggle("hidden", user.role !== "Admin");
  }
}

function renderProfileActivity(user) {
  const items = getItems();
  const claims = getClaims();
  const savedIds = getSavedIds();
  const myPosts = items.filter((item) =>
    item.ownerId === user.id || (!SUPABASE_ENABLED && item.ownerId === "202451635")
  );
  const lostCount = myPosts.filter((item) => item.status === "lost").length;
  const foundCount = myPosts.filter((item) => item.status === "found").length;
  const resolvedCount = myPosts.filter((item) => item.status === "resolved").length;

  document.getElementById("statLostPosts").textContent = SUPABASE_ENABLED ? lostCount : lostCount || 4;
  document.getElementById("statFoundPosts").textContent = SUPABASE_ENABLED ? foundCount : foundCount || 2;
  document.getElementById("statResolvedPosts").textContent = SUPABASE_ENABLED ? resolvedCount : resolvedCount || 3;

  const activePostsBadge = document.getElementById("myPostsBadge");
  if (activePostsBadge) {
    const activeCount = myPosts.filter((item) => item.status !== "resolved" && (item.approvalStatus || "Approved") === "Approved").length;
    const pendingCount = myPosts.filter((item) => item.approvalStatus === "Pending").length;
    activePostsBadge.textContent = pendingCount > 0 ? `${activeCount} Active • ${pendingCount} Pending` : `${activeCount} Active`;
  }

  const pendingClaimsBadge = document.getElementById("myClaimsBadge");
  if (pendingClaimsBadge) {
    const userClaims = SUPABASE_ENABLED
      ? claims.filter((claim) => claim.claimantId === user.id)
      : claims;
    pendingClaimsBadge.textContent = `${userClaims.filter((claim) => claim.status === "Pending").length} Pending`;
  }

  const savedBadge = document.getElementById("savedCountBadge");
  if (savedBadge) savedBadge.textContent = `${savedIds.length} Saved`;
}

function bindProfileSignOut() {
  const signOutBtn = document.getElementById("signOutBtn");
  if (!signOutBtn || signOutBtn.dataset.bound === "true") return;
  signOutBtn.dataset.bound = "true";
  signOutBtn.addEventListener("click", async () => {
    signOutBtn.disabled = true;
    await performSignOut("index.html");
  });
}

function initProfilePage() {
  const profileNameEl = document.getElementById("profileName");
  if (!profileNameEl) return;

  bindProfileSignOut();

  const storedUser = SUPABASE_ENABLED ? readStorage(STORAGE_KEYS.user, null) : getCurrentUser();
  if (SUPABASE_ENABLED && !storedUser?.authId) {
    document.getElementById("profileName").textContent = "Not signed in";
    document.getElementById("profileDept").textContent = "Sign in to view your SMUCT profile";
    document.getElementById("profileId").textContent = "ID: —";
    document.getElementById("profileEmail").textContent = "—";
    document.getElementById("profileRole").textContent = "Guest";
    document.getElementById("statLostPosts").textContent = "0";
    document.getElementById("statFoundPosts").textContent = "0";
    document.getElementById("statResolvedPosts").textContent = "0";
    document.getElementById("myPostsBadge").textContent = "0 Active";
    document.getElementById("myClaimsBadge").textContent = "0 Pending";
    document.getElementById("savedCountBadge").textContent = "0 Saved";
    return;
  }

  const user = storedUser || getCurrentUser();
  renderProfileIdentity(user);
  renderProfileActivity(user);

  const modal = document.getElementById("profileModal");
  const modalTitle = document.getElementById("profileModalTitle");
  const modalBody = document.getElementById("profileModalBody");
  const closeModalBtn = document.getElementById("closeProfileModal");

  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modal.classList.remove("hidden");
  }

  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", () => modal.classList.add("hidden"));
  }
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("hidden");
    });
  }

  const savedBtn = document.getElementById("openSavedBtn");
  if (savedBtn) {
    savedBtn.addEventListener("click", () => {
      const currentSaved = getSavedIds();
      const savedItems = getItems().filter((item) => currentSaved.includes(item.id));
      if (savedItems.length === 0) {
        openModal("Saved Items", "<p>No bookmarked items yet. Tap the star on any feed item to save it.</p>");
        return;
      }
      openModal(
        "Saved Items",
        savedItems
          .map(
            (item) => `
          <div class="manage-card">
            <div class="manage-card-top">
              <img src="${escapeHtml(safeImageSrc(item.image, "assets/images/navy-flask.jpg"))}" alt="${escapeHtml(item.title)}" class="manage-thumb" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/images/navy-flask.jpg';">
              <div class="manage-info">
                <h4 class="manage-title">${escapeHtml(item.title)}</h4>
                <div class="manage-meta">${escapeHtml(item.location)} &bull; ${escapeHtml(item.dateText)}</div>
                <a href="item-details.html?id=${encodeURIComponent(item.id)}" class="btn btn-outline btn-sm">Open Item</a>
              </div>
            </div>
          </div>`
          )
          .join("")
      );
    });
  }

  const safeIdBtn = document.getElementById("openSafeIdBtn");
  if (safeIdBtn) {
    safeIdBtn.addEventListener("click", () => {
      openModal(
        "Campus Safe ID",
        `
        <div class="safe-id-card">
          <div class="safe-id-title">SMUCT Verified Credential</div>
          <div class="safe-id-name">${escapeHtml(user.name)}</div>
          <div class="safe-id-meta">ID: ${escapeHtml(user.id)} &bull; ${escapeHtml(user.department)}</div>
          <div class="safe-id-meta">${escapeHtml(user.email)}</div>
        </div>
        <p class="callout-sub">Your campus ID is verified for Level 2 ownership claims and Student Affairs pickup.</p>
      `
      );
    });
  }

  const prefsBtn = document.getElementById("openPrefsBtn");
  if (prefsBtn) {
    prefsBtn.addEventListener("click", () => {
      const prefs = readStorage(STORAGE_KEYS.prefs, {
        matchAlerts: true,
        claimUpdates: true,
        emailDigest: false
      });
      openModal(
        "Notification Preferences",
        `
        <label class="pref-row">
          <span>Instant Match Alerts</span>
          <input type="checkbox" id="prefMatch" ${prefs.matchAlerts ? "checked" : ""}>
        </label>
        <label class="pref-row">
          <span>Claim Status Updates</span>
          <input type="checkbox" id="prefClaims" ${prefs.claimUpdates ? "checked" : ""}>
        </label>
        <label class="pref-row">
          <span>Weekly Campus Digest</span>
          <input type="checkbox" id="prefDigest" ${prefs.emailDigest ? "checked" : ""}>
        </label>
        <button type="button" id="savePrefsBtn" class="btn btn-primary btn-block mt-12">Save Preferences</button>
      `
      );
      document.getElementById("savePrefsBtn").addEventListener("click", () => {
        writeStorage(STORAGE_KEYS.prefs, {
          matchAlerts: document.getElementById("prefMatch").checked,
          claimUpdates: document.getElementById("prefClaims").checked,
          emailDigest: document.getElementById("prefDigest").checked
        });
        modal.classList.add("hidden");
        showToast("Notification preferences saved");
      });
    });
  }

  const editProfileBtn = document.getElementById("openEditProfileBtn");
  if (editProfileBtn) {
    editProfileBtn.addEventListener("click", () => {
      openModal(
        "Edit Profile",
        `
        <form id="editProfileForm">
          <div class="form-group">
            <label for="editUserName" class="form-label">Full Name</label>
            <div class="input-box">
              <input type="text" id="editUserName" class="form-input" value="${escapeHtml(user.name)}" required>
            </div>
          </div>
          <div class="form-group">
            <label for="editUserDept" class="form-label">Department</label>
            <div class="input-box">
              <input type="text" id="editUserDept" class="form-input" value="${escapeHtml(user.department)}" required>
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Save Changes</button>
        </form>
      `
      );
      document.getElementById("editProfileForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const updatedUser = {
          ...user,
          name: document.getElementById("editUserName").value.trim() || user.name,
          department: document.getElementById("editUserDept").value.trim() || user.department
        };
        try {
          await updateRemoteProfile(updatedUser);
        } catch (error) {
          if (SUPABASE_ENABLED) {
            reportSupabaseError(error, "update your profile");
            return;
          }
        }
        writeStorage(STORAGE_KEYS.user, updatedUser);
        modal.classList.add("hidden");
        initProfilePage();
        showToast("Profile updated");
      });
    });
  }

  bindProfileSignOut();
}

/* My Posts Page */
let postsFilter = "all";

function renderMyPosts() {
  const listEl = document.getElementById("myPostsList");
  const emptyEl = document.getElementById("myPostsEmpty");
  if (!listEl) return;

  const user = getCurrentUser();
  const items = getItems();
  const myPosts = items.filter((item) =>
    item.ownerId === user.id || (!SUPABASE_ENABLED && item.ownerId === "202451635")
  );
  const filtered =
    postsFilter === "all"
      ? myPosts
      : postsFilter === "pending"
      ? myPosts.filter((i) => i.approvalStatus === "Pending")
      : postsFilter === "rejected"
      ? myPosts.filter((i) => i.approvalStatus === "Rejected")
      : myPosts.filter((i) => i.status === postsFilter);

  if (filtered.length === 0) {
    listEl.innerHTML = "";
    emptyEl.classList.remove("hidden");
    return;
  }

  emptyEl.classList.add("hidden");
  listEl.innerHTML = filtered
    .map((item) => {
      const approvalStatus = item.approvalStatus || "Approved";
      const badgeClass =
        item.status === "resolved"
          ? "badge-resolved"
          : item.status === "found"
          ? "badge-found"
          : "badge-lost";
      const approvalBadgeClass =
        approvalStatus === "Approved"
          ? "badge-approved"
          : approvalStatus === "Rejected"
          ? "badge-rejected"
          : "badge-pending";
      const approvalLabel =
        approvalStatus === "Pending"
          ? "Pending Approval"
          : approvalStatus === "Rejected"
          ? "Rejected"
          : "Approved";
      const approvalBanner =
        approvalStatus === "Pending"
          ? `<div class="info-banner">${iconSvg("clock", "svg-icon-sm")}<span>${escapeHtml(item.approvalNote || "Waiting for admin approval before appearing in the public feed.")}</span></div>`
          : approvalStatus === "Rejected"
          ? `<div class="info-banner">${iconSvg("alert", "svg-icon-sm")}<span>${escapeHtml(item.approvalNote || "This post was rejected by an administrator.")}</span></div>`
          : "";
      const resolveAction =
        approvalStatus === "Approved"
          ? `<button type="button" class="btn btn-outline btn-sm" data-toggle-resolve="${item.id}">
              ${item.status === "resolved" ? "Reopen" : "Mark Resolved"}
            </button>`
          : "";
      return `
      <article class="manage-card">
        <div class="manage-card-top">
          <img src="${escapeHtml(safeImageSrc(item.image, "assets/images/navy-flask.jpg"))}" alt="${escapeHtml(item.title)}" class="manage-thumb" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/images/navy-flask.jpg';">
          <div class="manage-info">
            <div class="manage-title-row">
              <h3 class="manage-title">${escapeHtml(item.title)}</h3>
              <span class="badge ${badgeClass}">${escapeHtml(item.status)}</span>
            </div>
            <div class="manage-meta">${escapeHtml(item.category)} &bull; ${escapeHtml(item.location)}</div>
            <div class="manage-meta">${escapeHtml(item.dateText)} &bull; Ref #${escapeHtml(item.id)}</div>
            <div class="manage-meta"><span class="badge ${approvalBadgeClass}">${escapeHtml(approvalLabel)}</span></div>
          </div>
        </div>
        ${approvalBanner}
        <div class="manage-actions">
          <a href="item-details.html?id=${encodeURIComponent(item.id)}" class="btn btn-outline btn-sm">View</a>
          <button type="button" class="btn btn-secondary btn-sm" data-edit-post="${item.id}">Edit</button>
          ${resolveAction}
          <button type="button" class="btn btn-danger btn-sm" data-delete-post="${item.id}">Delete</button>
        </div>
      </article>
    `;
    })
    .join("");
}

function initMyPostsPage() {
  const listEl = document.getElementById("myPostsList");
  if (!listEl) return;

  document.querySelectorAll("[data-post-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-post-filter]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      postsFilter = btn.getAttribute("data-post-filter");
      renderMyPosts();
    });
  });

  const editModal = document.getElementById("editPostModal");
  const editForm = document.getElementById("editPostForm");
  const closeEditBtn = document.getElementById("closeEditModal");

  if (closeEditBtn) {
    closeEditBtn.addEventListener("click", () => editModal.classList.add("hidden"));
  }

  listEl.addEventListener("click", async (e) => {
    const deleteBtn = e.target.closest("[data-delete-post]");
    if (deleteBtn) {
      const id = deleteBtn.getAttribute("data-delete-post");
      try {
        if (SUPABASE_ENABLED) {
          await deleteRemoteItem(id);
          setAppItems(getItems().filter((item) => String(item.id) !== String(id)));
        } else {
          await saveItems(getItems().filter((item) => item.id !== id));
        }
      } catch (error) {
        if (SUPABASE_ENABLED) reportSupabaseError(error, "delete post");
        return;
      }
      renderMyPosts();
      showToast("Post removed");
      return;
    }

    const resolveBtn = e.target.closest("[data-toggle-resolve]");
    if (resolveBtn) {
      const id = resolveBtn.getAttribute("data-toggle-resolve");
      const currentItem = getItems().find((item) => String(item.id) === String(id));
      if (!currentItem) return;
      if ((currentItem.approvalStatus || "Approved") !== "Approved") {
        showToast("Only approved posts can be marked resolved.");
        return;
      }
      const nextStatus = currentItem.status === "resolved" ? "lost" : "resolved";
      try {
        if (SUPABASE_ENABLED) {
          const updatedItem = await updateRemoteItemStatus(id, nextStatus);
          setAppItems(getItems().map((item) => (String(item.id) === String(id) ? updatedItem : item)));
        } else {
          await saveItems(getItems().map((item) => (item.id === id ? { ...item, status: nextStatus } : item)));
        }
      } catch (error) {
        if (SUPABASE_ENABLED) reportSupabaseError(error, "update post status");
        return;
      }
      renderMyPosts();
      showToast("Post status updated");
      return;
    }

    const editBtn = e.target.closest("[data-edit-post]");
    if (editBtn) {
      const id = editBtn.getAttribute("data-edit-post");
      const item = getItems().find((i) => i.id === id);
      if (!item) return;
      document.getElementById("editPostId").value = item.id;
      document.getElementById("editPostTitle").value = item.title;
      document.getElementById("editPostLocation").value = item.location;
      document.getElementById("editPostStatus").value = item.status;
      document.getElementById("editPostDesc").value = item.description;
      editModal.classList.remove("hidden");
    }
  });

  if (editForm) {
    editForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("editPostId").value;
      const existing = getItems().find((item) => String(item.id) === String(id));
      if (!existing) return;
      const updates = {
        title: document.getElementById("editPostTitle").value.trim() || existing.title,
        location: document.getElementById("editPostLocation").value.trim() || existing.location,
        status: document.getElementById("editPostStatus").value,
        description: document.getElementById("editPostDesc").value.trim() || existing.description
      };
      try {
        if (SUPABASE_ENABLED) {
          const updatedItem = await updateRemoteItem(id, updates);
          setAppItems(getItems().map((item) => (String(item.id) === String(id) ? updatedItem : item)));
        } else {
          await saveItems(getItems().map((item) => (item.id === id ? { ...item, ...updates } : item)));
        }
      } catch (error) {
        if (SUPABASE_ENABLED) reportSupabaseError(error, "save post changes");
        return;
      }
      editModal.classList.add("hidden");
      renderMyPosts();
      showToast("Post changes saved");
    });
  }

  renderMyPosts();
}

/* My Claims Page */
let claimsFilter = "all";

function renderMyClaims() {
  const listEl = document.getElementById("myClaimsList");
  const emptyEl = document.getElementById("myClaimsEmpty");
  if (!listEl) return;

  const claims = getClaims();
  const filtered =
    claimsFilter === "all"
      ? claims
      : claims.filter((c) => c.status.toLowerCase() === claimsFilter);

  if (filtered.length === 0) {
    listEl.innerHTML = "";
    emptyEl.classList.remove("hidden");
    return;
  }

  emptyEl.classList.add("hidden");
  listEl.innerHTML = filtered
    .map((claim) => {
      const badgeClass =
        claim.status === "Approved"
          ? "badge-approved"
          : claim.status === "Rejected"
          ? "badge-rejected"
          : "badge-pending";
      return `
      <article class="manage-card">
        <div class="manage-card-top">
          <img src="${escapeHtml(safeImageSrc(claim.itemImage, "assets/images/navy-flask.jpg"))}" alt="${escapeHtml(claim.itemTitle)}" class="manage-thumb" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/images/navy-flask.jpg';">
          <div class="manage-info">
            <div class="manage-title-row">
              <h3 class="manage-title">${escapeHtml(claim.itemTitle)}</h3>
              <span class="badge ${badgeClass}">${escapeHtml(claim.status)}</span>
            </div>
            <div class="manage-meta">Claim ${escapeHtml(claim.id)} &bull; ${escapeHtml(claim.submittedAt)}</div>
            <div class="manage-meta">${escapeHtml(claim.description)}</div>
          </div>
        </div>
        <div class="info-banner">
          ${iconSvg("lock", "svg-icon-sm")}
          <span>${escapeHtml(claim.adminNote || "Under verification by Student Affairs.")}</span>
        </div>
        <div class="manage-actions">
          <a href="item-details.html?id=${encodeURIComponent(claim.itemId)}" class="btn btn-outline btn-sm">View Item</a>
        </div>
      </article>
    `;
    })
    .join("");
}

function initMyClaimsPage() {
  const listEl = document.getElementById("myClaimsList");
  if (!listEl) return;

  document.querySelectorAll("[data-claim-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-claim-filter]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      claimsFilter = btn.getAttribute("data-claim-filter");
      renderMyClaims();
    });
  });

  renderMyClaims();
}

document.addEventListener("DOMContentLoaded", () => {
  bindProfileSignOut();
  const cachedUser = SUPABASE_ENABLED ? readStorage(STORAGE_KEYS.user, null) : null;
  if (cachedUser?.authId && document.getElementById("profileName")) {
    renderProfileIdentity(cachedUser);
    renderProfileActivity(cachedUser);
  }
});

document.addEventListener("app:user-ready", () => {
  const user = readStorage(STORAGE_KEYS.user, null);
  if (user && document.getElementById("profileName")) {
    renderProfileIdentity(user);
    renderProfileActivity(user);
  }
});

document.addEventListener("app:data-ready", () => {
  initProfilePage();
  initMyPostsPage();
  initMyClaimsPage();
});
