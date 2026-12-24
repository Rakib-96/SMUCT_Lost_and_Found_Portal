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
  if (SUPABASE_CONFIGURED) {
    document.querySelector(".demo-fill-row")?.classList.add("hidden");
  }
  if (SUPABASE_CONFIGURED && !SUPABASE_ENABLED) {
    showAuthMsg(msgEl, "Supabase could not load. Check your connection and reload.", "error");
    form.querySelector('[type="submit"]').disabled = true;
    return;
  }

  document.getElementById("demoStudentBtn")?.addEventListener("click", () => {
    idInput.value = "sarah.202451635@smuct.ac.bd";
    pwInput.value = "smuct2026";
    showAuthMsg(msgEl, "Student demo credentials filled. Click Log In.", "success");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const idVal = idInput.value.trim();
    const pwVal = pwInput.value.trim();

    if (!idVal || pwVal.length < 6) {
      showAuthMsg(msgEl, "Enter your SMUCT email/ID and a password (min 6 chars).", "error");
      return;
    }

    if (SUPABASE_ENABLED) {
      if (!idVal.includes("@")) {
        showAuthMsg(msgEl, "Use your SMUCT email address to sign in.", "error");
        return;
      }
      const submitBtn = form.querySelector('[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      let error;
      try {
        ({ error } = await supabaseClient.auth.signInWithPassword({
          email: idVal,
          password: pwVal
        }));
      } catch (requestError) {
        if (submitBtn) submitBtn.disabled = false;
        showAuthMsg(msgEl, requestError.message, "error");
        return;
      }
      if (error) {
        if (submitBtn) submitBtn.disabled = false;
        showAuthMsg(msgEl, error.message, "error");
        return;
      }
      try {
        const profile = await getAuthenticatedProfile();
        writeStorage(STORAGE_KEYS.user, profile);
        showAuthMsg(msgEl, "Signed in! Opening your campus feed...", "success");
        setTimeout(() => {
          window.location.href = "home.html";
        }, 400);
      } catch (profileError) {
        await supabaseClient.auth.signOut();
        localStorage.removeItem(STORAGE_KEYS.user);
        if (submitBtn) submitBtn.disabled = false;
        showAuthMsg(msgEl, profileError.message, "error");
      }
      return;
    }

    const users = readStorage(STORAGE_KEYS.usersList, []);
    const matched = users.find((u) => u.email.toLowerCase() === idVal.toLowerCase() || u.id === idVal);
    const safeUser = matched
      ? { ...matched, role: matched.role === "Staff" ? "Staff" : "Student" }
      : { ...DEFAULT_USER, email: idVal.includes("@") ? idVal : DEFAULT_USER.email, role: "Student" };
    writeStorage(STORAGE_KEYS.user, safeUser);
    showAuthMsg(msgEl, "Signed in! Opening Explore Feed...", "success");
    setTimeout(() => { window.location.href = "home.html"; }, 400);
  });
}

function initAdminLoginForm() {
  const form = document.getElementById("adminLoginForm");
  if (!form) return;

  const emailInput = document.getElementById("adminEmail");
  const pwInput = document.getElementById("adminPassword");
  const msgEl = document.getElementById("adminLoginMessage");
  const submitBtn = document.getElementById("adminLoginSubmit") || form.querySelector('[type="submit"]');

  const params = new URLSearchParams(window.location.search);
  const reason = params.get("reason");
  if (reason === "auth") {
    showAuthMsg(msgEl, "Please sign in with an Administrator account to access the Admin Dashboard.", "error");
  } else if (reason === "denied") {
    showAuthMsg(msgEl, "Access denied. Only verified Administrator accounts can access the Admin Dashboard.", "error");
  }

  if (SUPABASE_CONFIGURED && !SUPABASE_ENABLED) {
    showAuthMsg(msgEl, "Supabase could not load. Check your connection and reload.", "error");
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  if (!SUPABASE_ENABLED) {
    showAuthMsg(msgEl, "Admin login requires Supabase authentication to verify your database role. No offline admin bypass is enabled.", "error");
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = pwInput.value;

    if (!email || !email.includes("@") || password.length < 6) {
      showAuthMsg(msgEl, "Enter a valid administrator email address and password (min 6 characters).", "error");
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    showAuthMsg(msgEl, "Verifying credentials and administrator role...", "success");

    try {
      const { error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });
      if (error) {
        if (submitBtn) submitBtn.disabled = false;
        showAuthMsg(msgEl, error.message, "error");
        return;
      }

      const profile = await verifyAdminRole();
      if (!profile) {
        await supabaseClient.auth.signOut();
        localStorage.removeItem(STORAGE_KEYS.user);
        if (submitBtn) submitBtn.disabled = false;
        showAuthMsg(msgEl, "Could not verify your account profile in the database.", "error");
        return;
      }

      if (profile.role !== "Admin") {
        await supabaseClient.auth.signOut();
        localStorage.removeItem(STORAGE_KEYS.user);
        if (submitBtn) submitBtn.disabled = false;
        showAuthMsg(
          msgEl,
          `Access denied. Your account role is "${profile.role}". Only verified Admin accounts can enter the Admin Dashboard.`,
          "error"
        );
        return;
      }

      writeStorage(STORAGE_KEYS.user, profile);
      showAuthMsg(msgEl, "Administrator role verified. Opening Admin Dashboard...", "success");
      setTimeout(() => {
        window.location.replace("admin-dashboard.html");
      }, 400);
    } catch (requestError) {
      await supabaseClient.auth.signOut().catch(() => {});
      localStorage.removeItem(STORAGE_KEYS.user);
      if (submitBtn) submitBtn.disabled = false;
      showAuthMsg(msgEl, requestError.message || "Authentication failed. Please try again.", "error");
    }
  });
}

function initSignupForm() {
  const form = document.getElementById("signupForm");
  if (!form) return;
  const msgEl = document.getElementById("signupMessage");
  if (SUPABASE_CONFIGURED && !SUPABASE_ENABLED) {
    showAuthMsg(msgEl, "Supabase could not load. Check your connection and reload.", "error");
    form.querySelector('[type="submit"]').disabled = true;
    return;
  }

  form.addEventListener("submit", async (e) => {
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

    if (SUPABASE_ENABLED) {
      let data;
      let error;
      try {
        ({ data, error } = await supabaseClient.auth.signUp({
          email,
          password: pw,
          options: {
            data: { student_id: id, full_name: name, department }
          }
        }));
      } catch (requestError) {
        showAuthMsg(msgEl, requestError.message, "error");
        return;
      }
      if (error) {
        showAuthMsg(msgEl, error.message, "error");
        return;
      }
      if (!data.session) {
        showAuthMsg(msgEl, "Account created. Confirm your email, then sign in.", "success");
        return;
      }
      try {
        const profile = await getAuthenticatedProfile();
        writeStorage(STORAGE_KEYS.user, profile);
        showAuthMsg(msgEl, "Account created! Redirecting to campus feed...", "success");
        setTimeout(() => { window.location.href = "home.html"; }, 500);
      } catch (profileError) {
        showAuthMsg(msgEl, profileError.message, "error");
      }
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
  const passwordUpdateForm = document.getElementById("passwordUpdateForm");
  if (SUPABASE_CONFIGURED && !SUPABASE_ENABLED) {
    showAuthMsg(msgEl, "Supabase could not load. Check your connection and reload.", "error");
    form.querySelector('[type="submit"]').disabled = true;
    return;
  }

  function showPasswordUpdateForm() {
    if (!passwordUpdateForm) return;
    form.classList.add("hidden");
    passwordUpdateForm.classList.remove("hidden");
    msgEl.classList.add("hidden");
  }

  if (SUPABASE_ENABLED && window.location.hash.includes("type=recovery")) {
    showPasswordUpdateForm();
  }
  if (SUPABASE_ENABLED) {
    supabaseClient.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") showPasswordUpdateForm();
    });
  }

  passwordUpdateForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = document.getElementById("newPassword").value;
    const confirmation = document.getElementById("confirmNewPassword").value;
    if (password.length < 8 || password !== confirmation) {
      showAuthMsg(msgEl, "Passwords must match and be at least 8 characters.", "error");
      return;
    }

    try {
      const { error } = await supabaseClient.auth.updateUser({ password });
      if (error) {
        showAuthMsg(msgEl, error.message, "error");
        return;
      }
      showAuthMsg(msgEl, "Password updated. You can now sign in.", "success");
      passwordUpdateForm.reset();
    } catch (error) {
      showAuthMsg(msgEl, error.message, "error");
    }
  });

  emailInput.addEventListener("input", () => {
    domainCheck.classList.toggle("hidden", !emailInput.value.trim().toLowerCase().endsWith("@smuct.ac.bd"));
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    if (!email.toLowerCase().endsWith("@smuct.ac.bd")) {
      showAuthMsg(msgEl, "Enter a valid @smuct.ac.bd university email.", "error");
      return;
    }
    if (SUPABASE_ENABLED) {
      let error;
      try {
        ({ error } = await supabaseClient.auth.resetPasswordForEmail(email, {
          redirectTo: new URL("forgot-password.html", window.location.href).href
        }));
      } catch (requestError) {
        showAuthMsg(msgEl, requestError.message, "error");
        return;
      }
      if (error) {
        showAuthMsg(msgEl, error.message, "error");
        return;
      }
    }
    showAuthMsg(msgEl, `Recovery link sent to ${email}. Check your SMUCT inbox.`, "success");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  setupPasswordToggles();
  initLoginForm();
  initAdminLoginForm();
  initSignupForm();
  initForgotPasswordForm();
});
