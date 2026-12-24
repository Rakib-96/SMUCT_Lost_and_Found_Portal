// Report Lost or Found Item logic

let reportType = "lost";
let selectedCategory = "Accessories";
let uploadedPhotos = [];

function mapLocationGroup(loc) {
  if (loc.includes("Library")) return "Library";
  if (loc.includes("Cafeteria")) return "Cafeteria";
  if (loc.includes("Sports")) return "Sports Field";
  return "Faculty Hall";
}

function renderPhotoPreviews() {
  const container = document.getElementById("photoPreviewList");
  if (!container) return;

  container.innerHTML = uploadedPhotos
    .map((photo, index) => `
      <div class="photo-preview-item">
        <img src="${escapeHtml(photo.previewUrl)}" alt="Preview ${index + 1}">
        ${index === 0 ? '<span class="main-photo-tag">Main</span>' : ""}
        <button type="button" class="remove-photo-btn" data-remove-photo="${index}" aria-label="Remove photo">&times;</button>
      </div>
    `)
    .join("");
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => resolve(ev.target.result);
    reader.onerror = () => reject(new Error("Could not read selected image."));
    reader.readAsDataURL(file);
  });
}

function initReportPage() {
  const toggleBtns = document.querySelectorAll("[data-report-type]");
  const submitBtn = document.getElementById("submitReportBtn");
  const photoInput = document.getElementById("photoUploadInput");
  const photoList = document.getElementById("photoPreviewList");
  const catButtons = document.querySelectorAll("[data-cat-chip]");
  const selectedCatLabel = document.getElementById("selectedCatLabel");
  const form = document.getElementById("reportForm");
  const messageEl = document.getElementById("reportMessage");
  const dateTimeInput = document.getElementById("itemDateTime");

  if (dateTimeInput && !dateTimeInput.value) {
    const now = new Date();
    dateTimeInput.value = now.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  toggleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      toggleBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      reportType = btn.getAttribute("data-report-type");
      submitBtn.textContent = reportType === "found" ? "Post Found Report" : "Post Lost Report";
    });
  });

  catButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      catButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedCategory = btn.getAttribute("data-cat-chip");
      selectedCatLabel.textContent = selectedCategory;
    });
  });

  if (photoInput) {
    photoInput.addEventListener("change", () => {
      const files = Array.from(photoInput.files || []);
      for (const file of files) {
        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
          messageEl.textContent = "Please upload a JPG, PNG, WebP, or GIF image.";
          messageEl.className = "form-message error";
          continue;
        }
        if (file.size > MAX_IMAGE_BYTES) {
          messageEl.textContent = "Each image must be 5 MB or smaller.";
          messageEl.className = "form-message error";
          continue;
        }
        const previewUrl = URL.createObjectURL(file);
        uploadedPhotos.push({ file, previewUrl });
        if (messageEl && messageEl.classList.contains("error")) {
          messageEl.className = "form-message hidden";
        }
      }
      renderPhotoPreviews();
      photoInput.value = "";
    });
  }

  if (photoList) {
    photoList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-photo]");
      if (!btn) return;
      const idx = Number(btn.getAttribute("data-remove-photo"));
      const removed = uploadedPhotos.splice(idx, 1)[0];
      if (removed?.previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(removed.previewUrl);
      }
      renderPhotoPreviews();
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = document.getElementById("itemTitle").value.trim();
      const location = document.getElementById("itemLocation").value;
      const dateTime = document.getElementById("itemDateTime").value.trim();
      const verification = document.getElementById("itemVerification").value;
      const details = document.getElementById("itemDetails").value.trim();

      if (uploadedPhotos.length === 0) {
        messageEl.textContent = "Please add at least 1 photo of the item.";
        messageEl.className = "form-message error";
        return;
      }

      if (!title || !location || !dateTime || !details) {
        messageEl.textContent = "Please complete all required item fields.";
        messageEl.className = "form-message error";
        return;
      }

      const user = getCurrentUser();
      if (SUPABASE_ENABLED && !user.authId) {
        messageEl.textContent = "Sign in with your SMUCT account before posting a report.";
        messageEl.className = "form-message error";
        return;
      }

      const defaultBtnLabel = reportType === "found" ? "Post Found Report" : "Post Lost Report";
      submitBtn.disabled = true;
      submitBtn.textContent = SUPABASE_ENABLED ? "Uploading photo..." : "Submitting...";

      try {
        const imageUrl = SUPABASE_ENABLED
          ? await uploadItemImage(uploadedPhotos[0].file, user.authId)
          : await fileToDataUrl(uploadedPhotos[0].file);

        submitBtn.textContent = "Submitting report...";

        const newItem = {
          id: String(Math.floor(8850 + Math.random() * 1000)),
          title,
          subtitle: details.slice(0, 56),
          status: reportType,
          category: selectedCategory,
          tag: selectedCategory.split(" ")[0],
          location,
          locationGroup: mapLocationGroup(location),
          dateText: dateTime,
          timeBucket: "24h",
          createdAt: Date.now(),
          image: imageUrl,
          description: details,
          loggedBy: `${user.name} (${user.role})`,
          heldAt: reportType === "found" ? "Student Affairs" : "Owner Contact Pending",
          verificationLevel: verification === "instant" ? "Level 2" : "Level 1",
          approvalStatus: "Pending",
          approvalNote: "",
          ownerId: user.id,
          authOwnerId: user.authId || ""
        };

        if (SUPABASE_ENABLED) {
          const created = await createRemoteItem(newItem);
          setAppItems([created, ...getItems()]);
        } else {
          await saveItems([newItem, ...getItems()]);
        }

        messageEl.textContent = "Report submitted! Waiting for admin approval before appearing in the public feed. Opening My Posts...";
        messageEl.className = "form-message success";
        setTimeout(() => { window.location.href = "my-posts.html"; }, 900);
      } catch (error) {
        messageEl.textContent = error.message || "Could not submit your report. Please try again.";
        messageEl.className = "form-message error";
        submitBtn.disabled = false;
        submitBtn.textContent = defaultBtnLabel;
      }
    });
  }

  renderPhotoPreviews();
}

document.addEventListener("app:data-ready", initReportPage);
