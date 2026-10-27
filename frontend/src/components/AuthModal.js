// Authentication Modal (Sign In / Register) Component
// Production-ready brutalist auth modal for RetroTape

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { showToast } from "../utils/toast.js";

export function initAuthModal() {
  const modalEl = document.createElement("div");
  modalEl.className = "modal-overlay";
  modalEl.id = "auth-modal";

  modalEl.innerHTML = `
    <div class="modal-dialog">
      <div class="modal-header">
        <div style="display: flex; gap: 8px;" id="auth-tab-buttons">
          <button class="btn btn-primary btn-sm" id="auth-tab-login">Sign In</button>
          <button class="btn btn-ghost btn-sm" id="auth-tab-register">Create Account</button>
        </div>
        <button class="modal-close-btn" id="auth-modal-close" aria-label="Close dialog">&times;</button>
      </div>

      <div class="modal-body">
        <!-- LOGIN FORM -->
        <form id="login-form">
          <div class="form-group">
            <label class="form-label">Username or Email *</label>
            <input 
              type="text" 
              id="login-identity" 
              class="form-input" 
              placeholder="Enter your username or email" 
              autocomplete="username"
              required 
            />
          </div>

          <div class="form-group">
            <label class="form-label">Password *</label>
            <input 
              type="password" 
              id="login-password" 
              class="form-input" 
              placeholder="••••••••" 
              autocomplete="current-password"
              required 
            />
          </div>

          <button type="submit" class="btn btn-primary" id="login-submit-btn" style="width: 100%; padding: 14px; margin-top: 8px;">
            Sign In to RetroTape
          </button>
        </form>

        <!-- REGISTER FORM -->
        <form id="register-form" style="display: none;">
          <div class="form-group">
            <label class="form-label">Full Name *</label>
            <input 
              type="text" 
              id="reg-fullname" 
              class="form-input" 
              placeholder="Your full name" 
              autocomplete="name"
              required 
            />
          </div>

          <div class="form-group">
            <label class="form-label">Email Address *</label>
            <input 
              type="email" 
              id="reg-email" 
              class="form-input" 
              placeholder="name@domain.com" 
              autocomplete="email"
              required 
            />
          </div>

          <div class="form-group">
            <label class="form-label">Username *</label>
            <input 
              type="text" 
              id="reg-username" 
              class="form-input" 
              placeholder="Choose a username" 
              autocomplete="username"
              required 
            />
          </div>

          <div class="form-group">
            <label class="form-label">Password *</label>
            <input 
              type="password" 
              id="reg-password" 
              class="form-input" 
              placeholder="At least 6 characters" 
              autocomplete="new-password"
              required 
            />
          </div>

          <div class="form-group">
            <label class="form-label">Avatar Image File *</label>
            <input type="file" id="reg-avatar" class="form-input" accept="image/*" required />
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 4px;">PNG, JPG, or WEBP profile picture</div>
          </div>

          <div class="form-group">
            <label class="form-label">Channel Cover Banner (Optional)</label>
            <input type="file" id="reg-cover" class="form-input" accept="image/*" />
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 4px;">Banner image for your channel header</div>
          </div>

          <button type="submit" class="btn btn-primary" id="register-submit-btn" style="width: 100%; padding: 14px; margin-top: 8px;">
            Create &amp; Register Account
          </button>
        </form>
      </div>
    </div>
  `;

  document.body.appendChild(modalEl);

  const closeBtn = modalEl.querySelector("#auth-modal-close");
  const tabLogin = modalEl.querySelector("#auth-tab-login");
  const tabRegister = modalEl.querySelector("#auth-tab-register");
  const loginForm = modalEl.querySelector("#login-form");
  const registerForm = modalEl.querySelector("#register-form");

  const closeModal = () => modalEl.classList.remove("open");
  closeBtn.addEventListener("click", closeModal);
  modalEl.addEventListener("click", (e) => {
    if (e.target === modalEl) closeModal();
  });

  window.addEventListener("modal:open-auth", (e) => {
    modalEl.classList.add("open");
    const mode = e.detail?.mode || "login";
    if (mode === "register") {
      showRegisterTab();
    } else {
      showLoginTab();
    }
  });

  function showLoginTab() {
    tabLogin.className = "btn btn-primary btn-sm";
    tabRegister.className = "btn btn-ghost btn-sm";
    loginForm.style.display = "block";
    registerForm.style.display = "none";
  }

  function showRegisterTab() {
    tabRegister.className = "btn btn-primary btn-sm";
    tabLogin.className = "btn btn-ghost btn-sm";
    registerForm.style.display = "block";
    loginForm.style.display = "none";
  }

  tabLogin.addEventListener("click", showLoginTab);
  tabRegister.addEventListener("click", showRegisterTab);

  // Handle Login
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const identity = modalEl.querySelector("#login-identity").value.trim();
    const password = modalEl.querySelector("#login-password").value;
    const submitBtn = modalEl.querySelector("#login-submit-btn");

    const isEmail = identity.includes("@");
    const credentials = {
      password,
      ...(isEmail ? { email: identity } : { username: identity }),
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Authenticating...";

    try {
      const res = await api.login(credentials);
      store.setUser(res.data.user);
      showToast(`Welcome back, ${res.data.user.fullName || res.data.user.username}!`, "success");
      closeModal();
      store.loadPlaylists();
      store.setView("home");
    } catch (err) {
      showToast(err.message || "Invalid credentials", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Sign In to RetroTape";
    }
  });

  // Handle Register
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fullName = modalEl.querySelector("#reg-fullname").value.trim();
    const email = modalEl.querySelector("#reg-email").value.trim();
    const username = modalEl.querySelector("#reg-username").value.trim();
    const password = modalEl.querySelector("#reg-password").value;
    const avatarFile = modalEl.querySelector("#reg-avatar").files[0];
    const coverFile = modalEl.querySelector("#reg-cover").files[0];
    const submitBtn = modalEl.querySelector("#register-submit-btn");

    if (!avatarFile) {
      showToast("Avatar image is required for profile creation", "error");
      return;
    }

    const formData = new FormData();
    formData.append("fullName", fullName);
    formData.append("email", email);
    formData.append("username", username);
    formData.append("password", password);
    formData.append("avatar", avatarFile);
    if (coverFile) {
      formData.append("coverImage", coverFile);
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Uploading avatar & creating account...";

    try {
      await api.register(formData);
      showToast("Account created successfully! Logging you in...", "success");

      // Auto login
      const loginRes = await api.login({ username, password });
      store.setUser(loginRes.data.user);
      closeModal();
      store.loadPlaylists();
      store.setView("home");
    } catch (err) {
      showToast(err.message || "Registration failed", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Create & Register Account";
    }
  });
}
