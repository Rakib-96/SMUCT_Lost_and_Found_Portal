// Report Lost or Found Item logic

let reportType = "lost";
let selectedCategory = "";
let uploadedPhoto = null;
let photoPreviewUrl = "";

function mapLocationGroup(loc) {
  if (loc.includes("Library")) return "Library";
  if (loc.includes("Cafeteria")) return "Cafeteria";
  if (loc.includes("Sports")) return "Sports Field";
  return "Faculty Hall";
}

function renderPhotoPreviews() {
  const container = document.getElementById("photoPreviewList");
  if (!container) return;

  if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
  photoPreviewUrl = uploadedPhoto ? URL.createObjectURL(uploadedPhoto) : "";
  container.innerHTML = uploadedPhoto
    ? `<div class="photo-preview-item">
        <img src="${photoPreviewUrl}" alt="Photo preview">
        <button type="button" class="remove-photo-btn" data-remove-photo aria-label="Remove photo">&times;</button>
      </div>`
    : "";
}

function readPhotoAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read the selected photo."));
    };
    reader.onerror = () => reject(reader.error || new Error("Could not read the selected photo."));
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
      const file = photoInput.files && photoInput.files[0];
      if (file && !file.type.startsWith("image/")) {
        messageEl.textContent = "Please choose an image file.";
        messageEl.className = "form-message error";
        photoInput.value = "";
        return;
      }
      uploadedPhoto = file || null;
      photoInput.value = "";
      renderPhotoPreviews();
    });
  }

  if (photoList) {
    photoList.addEventListener("click", (e) => {
      if (!e.target.closest("[data-remove-photo]")) return;
      uploadedPhoto = null;
      if (photoInput) photoInput.value = "";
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

      if (!title || !selectedCategory || !location || !dateTime || !details) {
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
      const newItem = {
        id: crypto.randomUUID(),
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
        image: null,
        description: details,
        loggedBy: `${user.name} (${user.role})`,
        heldAt: reportType === "found" ? "Student Affairs" : "Owner Contact Pending",
        verificationLevel: verification === "instant" ? "Level 2" : "Level 1",
        ownerId: user.id
      };

      let uploadedPhotoPath = "";
      try {
        if (uploadedPhoto) {
          if (SUPABASE_ENABLED) {
            const uploaded = await uploadItemPhoto(uploadedPhoto, newItem.id);
            newItem.image = uploaded.url;
            uploadedPhotoPath = uploaded.path;
          } else {
            newItem.image = await readPhotoAsDataUrl(uploadedPhoto);
          }
        }
        await saveItems([newItem, ...getItems()]);
      } catch (error) {
        if (uploadedPhotoPath) {
          try {
            await removeUploadedItemPhoto(uploadedPhotoPath);
          } catch (cleanupError) {
            console.error("Could not remove the uploaded photo after the report failed:", cleanupError);
            messageEl.textContent = `${error.message} The uploaded photo could not be removed; contact support if it remains visible.`;
            messageEl.className = "form-message error";
            return;
          }
        }
        messageEl.textContent = error.message;
        messageEl.className = "form-message error";
        return;
      }

      const stats = readStorage(STORAGE_KEYS.stats, { activePosts: 142, pendingClaims: 8, resolvedItems: 389, registeredUsers: 2450 });
      stats.activePosts += 1;
      writeStorage(STORAGE_KEYS.stats, stats);

      messageEl.textContent = "Report posted successfully! Opening My Posts...";
      messageEl.className = "form-message success";
      setTimeout(() => { window.location.href = "my-posts.html"; }, 600);
    });
  }

  renderPhotoPreviews();
}

document.addEventListener("app:data-ready", initReportPage);
