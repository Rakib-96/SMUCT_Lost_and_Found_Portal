// Report Lost or Found Item logic

let reportType = "lost";
let selectedCategory = "Accessories";
let uploadedPhotos = ["assets/images/navy-flask.jpg"];

const CATEGORY_IMAGE_MAP = {
  Electronics: "assets/images/airpods-pro.jpg",
  "Cards & IDs": "assets/images/student-id.jpg",
  Keys: "assets/images/campus-keys.jpg",
  Bags: "assets/images/leather-backpack.jpg",
  Accessories: "assets/images/navy-flask.jpg",
  "Books & Notes": "assets/images/calculator.jpg",
  Clothing: "assets/images/leather-backpack.jpg"
};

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
    .map((src, index) => `
      <div class="photo-preview-item">
        <img src="${src}" alt="Preview ${index + 1}">
        ${index === 0 ? '<span class="main-photo-tag">Main</span>' : ""}
        <button type="button" class="remove-photo-btn" data-remove-photo="${index}" aria-label="Remove photo">&times;</button>
      </div>
    `)
    .join("");
}

function initReportPage() {
  const toggleBtns = document.querySelectorAll("[data-report-type]");
  const submitBtn = document.getElementById("submitReportBtn");
  const photoInput = document.getElementById("photoUploadInput");
  const photoList = document.getElementById("photoPreviewList");
  const addSampleBtn = document.getElementById("addSamplePhotoBtn");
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
      Array.from(photoInput.files || []).forEach((file) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          uploadedPhotos.push(ev.target.result);
          renderPhotoPreviews();
        };
        reader.readAsDataURL(file);
      });
      photoInput.value = "";
    });
  }

  if (addSampleBtn) {
    addSampleBtn.addEventListener("click", () => {
      uploadedPhotos.push(CATEGORY_IMAGE_MAP[selectedCategory] || "assets/images/navy-flask.jpg");
      renderPhotoPreviews();
      showToast("Sample photo attached");
    });
  }

  if (photoList) {
    photoList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-photo]");
      if (!btn) return;
      uploadedPhotos.splice(Number(btn.getAttribute("data-remove-photo")), 1);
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
        image: uploadedPhotos[0],
        description: details,
        loggedBy: `${user.name} (${user.role})`,
        heldAt: reportType === "found" ? "Student Affairs" : "Owner Contact Pending",
        verificationLevel: verification === "instant" ? "Level 2" : "Level 1",
        ownerId: user.id
      };

      try {
        await saveItems([newItem, ...getItems()]);
      } catch (error) {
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
