/* Item Details and Ownership Claim interactions */

let activeItem = null;
let claimEvidenceDataUrl = "";
let claimEvidenceFilename = "";

function getQueryId() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id");
}

function renderItemDetails() {
  const itemId = getQueryId();
  const items = getItems();
  activeItem = itemId
    ? items.find((i) => i.id === itemId)
    : items.find((i) => i.id === "8842") || items[0];
  if (!activeItem || !canViewResolvedItem(activeItem)) {
    activeItem = null;
    const main = document.querySelector("main.narrow-container");
    if (main) {
      main.innerHTML = `
        <section class="card">
          <h1>Item unavailable</h1>
          <p>This item may have been removed or is only visible to its poster, administrator, or approved claimant.</p>
          <a href="home.html" class="btn btn-primary">Back to items</a>
        </section>
      `;
    }
    return;
  }

  const savedIds = getSavedIds();
  const isSaved = savedIds.includes(activeItem.id);

  const detailImg = document.getElementById("detailImage");
  detailImg.onerror = () => {
    detailImg.onerror = null;
    detailImg.src = "assets/images/navy-flask.jpg";
  };
  detailImg.src = safeImageSrc(activeItem.image, "assets/images/navy-flask.jpg");
  detailImg.alt = activeItem.title;

  const statusBadge = document.getElementById("detailStatusBadge");
  statusBadge.className = `badge ${activeItem.status === "found" ? "badge-found" : activeItem.status === "resolved" ? "badge-resolved" : "badge-lost"}`;
  statusBadge.innerHTML = `<span class="status-dot ${activeItem.status === "found" ? "dot-found" : "dot-lost"}"></span> ${activeItem.status.toUpperCase()} PROPERTY`;

  document.getElementById("detailLocationBar").textContent = activeItem.location;
  document.getElementById("detailTimeBar").textContent = activeItem.dateText;
  document.getElementById("detailCategory").textContent = activeItem.category.toUpperCase();
  document.getElementById("detailRefId").textContent = `#${activeItem.id}`;
  document.getElementById("detailTitle").textContent = activeItem.title;
  document.getElementById("detailSubtitle").textContent = activeItem.subtitle || "Campus item report";
  document.getElementById("detailFieldNote").textContent = activeItem.description;
  document.getElementById("detailLoggedBy").textContent = activeItem.loggedBy || "Campus Safety";
  document.getElementById("detailHeldAt").textContent = activeItem.heldAt || "Student Affairs";
  document.getElementById("detailLevel").textContent = activeItem.verificationLevel || "Level 2";

  const bookmarkBtn = document.getElementById("detailBookmarkBtn");
  bookmarkBtn.classList.toggle("saved", isSaved);
  bookmarkBtn.innerHTML = iconSvg(isSaved ? "bookmarkFilled" : "bookmark");
}

function initDetailsPage() {
  renderItemDetails();

  const bookmarkBtn = document.getElementById("detailBookmarkBtn");
  const shareBtn = document.getElementById("detailShareBtn");
  const evidenceInput = document.getElementById("claimEvidenceInput");
  const previewWrap = document.getElementById("evidencePreviewWrap");
  const previewImg = document.getElementById("evidencePreviewImg");
  const previewName = document.getElementById("evidencePreviewName");
  const helpBtn = document.getElementById("claimHelpBtn");
  const form = document.getElementById("claimForm");
  const messageEl = document.getElementById("claimMessage");

  if (bookmarkBtn) {
    bookmarkBtn.addEventListener("click", () => {
      if (!activeItem) return;
      const nowSaved = toggleBookmark(activeItem.id);
      bookmarkBtn.classList.toggle("saved", nowSaved);
      bookmarkBtn.innerHTML = iconSvg(nowSaved ? "bookmarkFilled" : "bookmark");
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener("click", () => {
      if (navigator.clipboard && window.location.href) {
        navigator.clipboard.writeText(window.location.href).catch(() => {});
      }
      showToast("Item link copied to clipboard");
    });
  }

  if (evidenceInput) {
    evidenceInput.addEventListener("change", () => {
      const file = evidenceInput.files && evidenceInput.files[0];
      if (!file) return;
      claimEvidenceFilename = file.name;
      const reader = new FileReader();
      reader.onload = (ev) => {
        claimEvidenceDataUrl = ev.target.result;
        previewImg.src = claimEvidenceDataUrl;
        previewName.textContent = claimEvidenceFilename;
        previewWrap.classList.remove("hidden");
      };
      reader.readAsDataURL(file);
    });
  }

  if (helpBtn) {
    helpBtn.addEventListener("click", () => {
      showToast("Include serial digits, stickers, or receipt to speed up verification.");
    });
  }

  if (form) {
    const approvalStatus = activeItem?.approvalStatus || "Approved";
    if (approvalStatus !== "Approved") {
      const submitBtn = form.querySelector('[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      if (messageEl) {
        messageEl.textContent =
          approvalStatus === "Pending"
            ? "This post is waiting for admin approval. Ownership claims will be enabled once it is approved."
            : "This post was rejected by an administrator and cannot accept claims.";
        messageEl.className = "form-message error";
      }
    }
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!activeItem) return;
      if ((activeItem.approvalStatus || "Approved") !== "Approved") {
        messageEl.textContent = "Claims can only be submitted on approved posts.";
        messageEl.className = "form-message error";
        return;
      }

      const description = document.getElementById("ownershipDesc").value.trim();
      if (description.length < 10) {
        messageEl.textContent = "Please provide at least 10 characters describing proof of ownership.";
        messageEl.className = "form-message error";
        return;
      }

      const user = getCurrentUser();
      if (SUPABASE_ENABLED && !user.authId) {
        messageEl.textContent = "Sign in with your SMUCT account before submitting a claim.";
        messageEl.className = "form-message error";
        return;
      }
      const claims = readStorage(STORAGE_KEYS.claims, []);
      const adminClaims = readStorage(STORAGE_KEYS.adminClaims, []);
      const newClaimId = `CLM-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      const newClaim = {
        id: newClaimId,
        itemId: activeItem.id,
        itemTitle: activeItem.title,
        itemImage: activeItem.image,
        claimantName: user.name,
        claimantId: user.id,
        description,
        evidenceName: claimEvidenceFilename,
        status: "Pending",
        submittedAt: "Just now",
        adminNote: "Queued for Student Affairs review."
      };

      const newAdminClaim = {
        id: newClaimId,
        itemId: activeItem.id,
        itemTitle: activeItem.title,
        itemImage: activeItem.image,
        claimant: `${user.name} (${user.department})`,
        location: activeItem.location,
        timeAgo: "Just now",
        description,
        evidenceImage: claimEvidenceDataUrl || activeItem.image,
        status: "Pending"
      };

      try {
        await createRemoteClaim(newClaim, activeItem, user, claimEvidenceDataUrl);
      } catch (error) {
        if (SUPABASE_ENABLED) {
          reportSupabaseError(error, "submit your claim");
          messageEl.textContent = error.message;
          messageEl.className = "form-message error";
          return;
        }
      }
      writeStorage(STORAGE_KEYS.claims, [newClaim, ...claims]);
      writeStorage(STORAGE_KEYS.adminClaims, [newAdminClaim, ...adminClaims]);

      const stats = readStorage(STORAGE_KEYS.stats, {
        activePosts: 142,
        pendingClaims: 8,
        resolvedItems: 389,
        registeredUsers: 2450
      });
      stats.pendingClaims += 1;
      writeStorage(STORAGE_KEYS.stats, stats);

      messageEl.innerHTML = `Ownership claim <strong>${newClaimId}</strong> submitted! <a href="my-claims.html" class="text-link">View My Claims</a>`;
      messageEl.className = "form-message success";
      form.reset();
      previewWrap.classList.add("hidden");
      showToast("Ownership claim submitted");
    });
  }
}

document.addEventListener("app:data-ready", initDetailsPage);
