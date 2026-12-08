// Login, Sign Up, and Forgot Password interactions

function setupPasswordToggles() {
  document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.getAttribute("data-toggle-pw"));
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      btn.innerHTML = iconSvg(show ? "eyeOff" : "eye");
    });
  });
}

function showAuthMsg(el, text, type) {
  if (!el) return;
  el.textContent = text;
  el.className = `form-message ${type}`;
}

function initLoginForm() {
  const form = document.getElementById("loginForm");
  if (!form) return;

  const idInput = document.getElementById("loginIdentifier");
  const pwInput = document.getElementById("loginPassword");
  const msgEl = document.getElementById("loginMessage");

  document.getElementById("demoStudentBtn")?.addEventListener("click", () => {
    idInput.value = "sarah.202451635@smuct.ac.bd";
    pwInput.value = "smuct2026";
    showAuthMsg(msgEl, "Student demo credentials filled. Click Log In.", "success");
  });

  document.getElementById("demoAdminBtn")?.addEventListener("click", () => {
    idInput.value = "admin@smuct.ac.bd";
    pwInput.value = "admin2026";
    showAuthMsg(msgEl, "Admin demo credentials filled. Click Log In.", "success");
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const idVal = idInput.value.trim();
    const pwVal = pwInput.value.trim();

    if (!idVal || pwVal.length < 6) {
      showAuthMsg(msgEl, "Enter your SMUCT email/ID and a password (min 6 chars).", "error");
      return;
    }

    if (idVal.toLowerCase().includes("admin")) {
      writeStorage(STORAGE_KEYS.user, {
        id: "ADM-001",
        name: "Campus Admin",
        email: "admin@smuct.ac.bd",
        department: "Student Affairs",
        role: "Admin",
        avatar: "assets/images/avatar-admin.jpg"
      });
      showAuthMsg(msgEl, "Admin signed in. Opening Admin Console...", "success");
      setTimeout(() => { window.location.href = "admin-dashboard.html"; }, 400);
      return;
    }

    const users = readStorage(STORAGE_KEYS.usersList, []);
    const matched = users.find((u) => u.email.toLowerCase() === idVal.toLowerCase() || u.id === idVal);
    writeStorage(STORAGE_KEYS.user, matched || { ...DEFAULT_USER, email: idVal.includes("@") ? idVal : DEFAULT_USER.email });
    showAuthMsg(msgEl, "Signed in! Opening Explore Feed...", "success");
    setTimeout(() => { window.location.href = "home.html"; }, 400);
  });
}

function initSignupForm() {
  const form = document.getElementById("signupForm");
  if (!form) return;
  const msgEl = document.getElementById("signupMessage");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("fullName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const id = document.getElementById("studentId").value.trim();
    const department = document.getElementById("department").value.trim();
    const pw = document.getElementById("signupPassword").value;
    const confirmPw = document.getElementById("confirmPassword").value;
    const agreed = document.getElementById("agreeTerms").checked;

    if (!name || !email || !id || !department || !pw || !confirmPw) {
      showAuthMsg(msgEl, "Please complete all required fields.", "error");
      return;
    }
    if (!email.toLowerCase().endsWith("@smuct.ac.bd")) {
      showAuthMsg(msgEl, "Use your official @smuct.ac.bd email.", "error");
      return;
    }
    if (pw.length < 8 || pw !== confirmPw) {
      showAuthMsg(msgEl, "Passwords must match and be at least 8 characters.", "error");
      return;
    }
    if (!agreed) {
      showAuthMsg(msgEl, "Please agree to the Campus Community Guidelines.", "error");
      return;
    }

    const newUser = { id, name, email, department, role: "Student", avatar: "assets/images/avatar-sarah.jpg" };
    writeStorage(STORAGE_KEYS.usersList, [...readStorage(STORAGE_KEYS.usersList, []), newUser]);
    writeStorage(STORAGE_KEYS.user, newUser);
    showAuthMsg(msgEl, "Account created! Redirecting to campus feed...", "success");
    setTimeout(() => { window.location.href = "home.html"; }, 500);
  });
}

function initForgotPasswordForm() {
  const form = document.getElementById("forgotForm");
  if (!form) return;
  const emailInput = document.getElementById("resetEmail");
  const domainCheck = document.getElementById("domainCheck");
  const msgEl = document.getElementById("forgotMessage");

  emailInput.addEventListener("input", () => {
    domainCheck.classList.toggle("hidden", !emailInput.value.trim().toLowerCase().endsWith("@smuct.ac.bd"));
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    if (!email.toLowerCase().endsWith("@smuct.ac.bd")) {
      showAuthMsg(msgEl, "Enter a valid @smuct.ac.bd university email.", "error");
      return;
    }
    showAuthMsg(msgEl, `Recovery link sent to ${email}. Check your SMUCT inbox.`, "success");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  setupPasswordToggles();
  initLoginForm();
  initSignupForm();
  initForgotPasswordForm();
});
