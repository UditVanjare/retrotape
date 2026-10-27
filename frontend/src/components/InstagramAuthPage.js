// HostTube / RetroTape Brutalist Member Entry & Authentication Page
// 100% Faithful to the Reference Design: Warm paper background, bold typography,
// physical cassette tapes with custom names (no 'first video' or 'jai mata di'),
// hard-shadow brutalist cards, SHOW password toggle, and high-visibility error banners.

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { showToast } from "../utils/toast.js";

// Helper to generate default avatar File for user registration
export async function generateDefaultBrutalistAvatar(name = "HostTube User") {
  return new Promise((resolve) => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext("2d");

      // HostTube orange background
      ctx.fillStyle = "#FF3E00";
      ctx.fillRect(0, 0, 256, 256);

      // Inner border
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 12;
      ctx.strokeRect(6, 6, 244, 244);

      // Initials in bold brutalist font
      const initials = name
        .trim()
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "HT";

      ctx.fillStyle = "#000000";
      ctx.font = "900 96px 'Space Grotesk', -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(initials, 128, 134);

      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], "avatar.png", { type: "image/png" });
          resolve(file);
        } else {
          resolve(null);
        }
      }, "image/png");
    } catch (e) {
      console.warn("Could not generate default avatar canvas:", e);
      resolve(null);
    }
  });
}

export function renderInstagramAuthPage(container, options = {}) {
  const { initialMode = "login" } = options;

  container.innerHTML = `
    <div class="ht-auth-page" id="hosttube-auth-page">
      
      <!-- TOP NAV / BRAND HEADER -->
      <header class="ht-auth-header">
        <div class="ht-brand-logo">
          <div class="ht-logo-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="#FFFFFF">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
          </div>
          <span class="ht-brand-text">HostTube</span>
        </div>
      </header>

      <!-- MAIN CONTAINER -->
      <main class="ht-auth-main">
        <div class="ht-auth-grid">
          
          <!-- LEFT COLUMN: EDITORIAL HEADLINE & CASSETTE SHOWCASE -->
          <div class="ht-showcase-column">
            
            <div class="ht-welcome-tag">
              <span class="ht-orange-sq"></span>
              <span class="ht-tag-text">WELCOME BACK</span>
            </div>

            <h1 class="ht-headline">
              REWIND.<br />
              RECORD.<br />
              SHARE.
            </h1>

            <!-- CASSETTE TAPES SHOWCASE BOX -->
            <div class="ht-tape-vault-box">
              <div class="ht-stripes-bg"></div>

              <!-- BACK TAPE: SIDE B - SYNTHWAVE DREAMS -->
              <div class="ht-cassette ht-cassette-back">
                <div class="ht-tape-header-label ht-tape-label-white">
                  <span class="ht-side-tag">SIDE B</span>
                  <span class="ht-tape-title">SYNTHWAVE DREAMS</span>
                </div>
                <div class="ht-tape-body">
                  <div class="ht-spool-hole ht-spool-large">
                    <div class="ht-spool-inner-circle"></div>
                  </div>
                  <div class="ht-tape-view-window">
                    <div class="ht-tape-reel-line"></div>
                  </div>
                  <div class="ht-spool-hole ht-spool-gear">
                    <div class="ht-gear-teeth"></div>
                  </div>
                </div>
              </div>

              <!-- FRONT TAPE: SIDE A - CYBER CHRONICLES -->
              <div class="ht-cassette ht-cassette-front">
                <div class="ht-tape-header-label ht-tape-label-orange">
                  <span class="ht-side-tag">SIDE A</span>
                  <span class="ht-tape-title">CYBER CHRONICLES</span>
                </div>
                <div class="ht-tape-body">
                  <div class="ht-spool-gear-toothed">
                    <div class="ht-cog-tooth t1"></div>
                    <div class="ht-cog-tooth t2"></div>
                    <div class="ht-cog-tooth t3"></div>
                    <div class="ht-cog-tooth t4"></div>
                    <div class="ht-cog-tooth t5"></div>
                    <div class="ht-cog-tooth t6"></div>
                    <div class="ht-cog-center">
                      <span class="ht-red-pin"></span>
                    </div>
                  </div>

                  <div class="ht-tape-view-window">
                    <div class="ht-tape-reel-line"></div>
                  </div>

                  <div class="ht-spool-gear-toothed">
                    <div class="ht-cog-tooth t1"></div>
                    <div class="ht-cog-tooth t2"></div>
                    <div class="ht-cog-tooth t3"></div>
                    <div class="ht-cog-tooth t4"></div>
                    <div class="ht-cog-tooth t5"></div>
                    <div class="ht-cog-tooth t6"></div>
                    <div class="ht-cog-center">
                      <span class="ht-red-pin"></span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>

          <!-- RIGHT COLUMN: BRUTALIST MEMBER ENTRY CARD -->
          <div class="ht-card-column">
            <div class="ht-brutalist-card">
              
              <!-- CARD HEADER BAR -->
              <div class="ht-card-top-bar" id="ht-card-top-bar">
                MEMBER ENTRY
              </div>

              <div class="ht-card-body">

                <!-- LOGIN VIEW -->
                <div id="ht-login-view">
                  <h2 class="ht-card-title">Log in to HostTube</h2>

                  <!-- INLINE ERROR BANNER FOR LOGIN (High Visibility Brutalist Alert) -->
                  <div class="ht-error-banner" id="ht-login-error" role="alert" style="display: none;">
                    <div class="ht-error-badge">! ERROR</div>
                    <div class="ht-error-message" id="ht-login-error-msg"></div>
                  </div>

                  <form id="ht-login-form" novalidate>
                    
                    <!-- USERNAME OR EMAIL -->
                    <div class="ht-form-group">
                      <label class="ht-field-label" for="ht-login-identity">USERNAME OR EMAIL</label>
                      <input 
                        type="text" 
                        id="ht-login-identity" 
                        class="ht-text-input" 
                        autocomplete="username"
                        autocapitalize="off"
                        spellcheck="false"
                        required 
                      />
                    </div>

                    <!-- PASSWORD WITH SHOW/HIDE TOGGLE -->
                    <div class="ht-form-group">
                      <label class="ht-field-label" for="ht-login-password">PASSWORD</label>
                      <div class="ht-password-input-group">
                        <input 
                          type="password" 
                          id="ht-login-password" 
                          class="ht-password-field" 
                          autocomplete="current-password"
                          required 
                        />
                        <button type="button" class="ht-show-btn" id="ht-login-pwd-toggle" tabindex="-1">
                          SHOW
                        </button>
                      </div>
                    </div>

                    <!-- PRIMARY LOGIN BUTTON -->
                    <button type="submit" class="ht-btn-primary" id="ht-login-submit-btn">
                      Log in
                    </button>

                  </form>

                  <!-- FORGOTTEN PASSWORD -->
                  <div class="ht-forgot-wrap">
                    <a href="javascript:void(0)" class="ht-forgot-link" id="ht-forgot-link">Forgotten password?</a>
                  </div>

                  <!-- OR DIVIDER -->
                  <div class="ht-divider-row">
                    <div class="ht-divider-line"></div>
                    <span class="ht-divider-text">OR</span>
                    <div class="ht-divider-line"></div>
                  </div>

                  <!-- CREATE NEW ACCOUNT BUTTON -->
                  <button type="button" class="ht-btn-secondary" id="ht-switch-to-register">
                    Create new account
                  </button>

                  <!-- DEMO INSTANT ACCESS BUTTON -->
                  <button type="button" class="ht-demo-access-btn" id="ht-demo-login-btn">
                    <span>⚡ Quick Demo Access (1-Click)</span>
                  </button>

                </div>

                <!-- REGISTER / CREATE ACCOUNT VIEW -->
                <div id="ht-register-view" style="display: none;">
                  <h2 class="ht-card-title">Create Account</h2>
                  <p class="ht-card-subtitle">Join the sovereign tape vault &amp; broadcast community.</p>

                  <!-- INLINE ERROR BANNER FOR REGISTER -->
                  <div class="ht-error-banner" id="ht-register-error" role="alert" style="display: none;">
                    <div class="ht-error-badge">! ERROR</div>
                    <div class="ht-error-message" id="ht-register-error-msg"></div>
                  </div>

                  <form id="ht-register-form" novalidate>
                    
                    <div class="ht-form-group">
                      <label class="ht-field-label" for="ht-reg-fullname">FULL NAME</label>
                      <input 
                        type="text" 
                        id="ht-reg-fullname" 
                        class="ht-text-input" 
                        placeholder="e.g. Alex Miller"
                        autocomplete="name"
                        required 
                      />
                    </div>

                    <div class="ht-form-group">
                      <label class="ht-field-label" for="ht-reg-email">EMAIL ADDRESS</label>
                      <input 
                        type="email" 
                        id="ht-reg-email" 
                        class="ht-text-input" 
                        placeholder="name@domain.com"
                        autocomplete="email"
                        required 
                      />
                    </div>

                    <div class="ht-form-group">
                      <label class="ht-field-label" for="ht-reg-username">USERNAME</label>
                      <input 
                        type="text" 
                        id="ht-reg-username" 
                        class="ht-text-input" 
                        placeholder="Choose unique username"
                        autocomplete="username"
                        autocapitalize="off"
                        required 
                      />
                    </div>

                    <div class="ht-form-group">
                      <label class="ht-field-label" for="ht-reg-password">PASSWORD</label>
                      <div class="ht-password-input-group">
                        <input 
                          type="password" 
                          id="ht-reg-password" 
                          class="ht-password-field" 
                          placeholder="Min 6 characters"
                          autocomplete="new-password"
                          required 
                        />
                        <button type="button" class="ht-show-btn" id="ht-reg-pwd-toggle" tabindex="-1">
                          SHOW
                        </button>
                      </div>
                    </div>

                    <!-- AVATAR SELECTION -->
                    <div class="ht-form-group">
                      <label class="ht-field-label">PROFILE AVATAR (OPTIONAL)</label>
                      <div class="ht-avatar-row">
                        <div class="ht-avatar-thumb" id="ht-reg-avatar-thumb">HT</div>
                        <div class="ht-avatar-meta">
                          <label for="ht-reg-avatar-input" class="ht-avatar-choose-btn">Choose Image</label>
                          <input type="file" id="ht-reg-avatar-input" accept="image/*" style="display: none;" />
                          <span class="ht-avatar-hint" id="ht-reg-avatar-hint">Auto avatar provided if empty</span>
                        </div>
                      </div>
                    </div>

                    <button type="submit" class="ht-btn-primary" id="ht-register-submit-btn">
                      Create &amp; Register Account
                    </button>

                  </form>

                  <div class="ht-divider-row" style="margin-top: 16px;">
                    <div class="ht-divider-line"></div>
                    <span class="ht-divider-text">OR</span>
                    <div class="ht-divider-line"></div>
                  </div>

                  <button type="button" class="ht-btn-secondary" id="ht-switch-to-login">
                    Already have an account? Log in
                  </button>

                </div>

              </div>
            </div>
          </div>

        </div>
      </main>

      <!-- BOTTOM FOOTER -->
      <footer class="ht-auth-footer">
        <div class="ht-footer-left">
          &copy; 2026 HostTube. All rights reserved.
        </div>
        <div class="ht-footer-right">
          <a href="javascript:void(0)" id="ht-footer-terms">Terms &amp; Conditions</a>
          <a href="javascript:void(0)" id="ht-footer-privacy">Privacy Policy</a>
          <a href="javascript:void(0)" id="ht-footer-api">Cloudinary API Specs</a>
        </div>
      </footer>

    </div>
  `;

  // Grab element references
  const loginView = container.querySelector("#ht-login-view");
  const registerView = container.querySelector("#ht-register-view");
  const cardTopBar = container.querySelector("#ht-card-top-bar");
  const switchToRegisterBtn = container.querySelector("#ht-switch-to-register");
  const switchToLoginBtn = container.querySelector("#ht-switch-to-login");

  // Login elements
  const loginForm = container.querySelector("#ht-login-form");
  const loginIdentityInput = container.querySelector("#ht-login-identity");
  const loginPasswordInput = container.querySelector("#ht-login-password");
  const loginPwdToggle = container.querySelector("#ht-login-pwd-toggle");
  const loginSubmitBtn = container.querySelector("#ht-login-submit-btn");
  const loginErrorBanner = container.querySelector("#ht-login-error");
  const loginErrorMsg = container.querySelector("#ht-login-error-msg");
  const demoLoginBtn = container.querySelector("#ht-demo-login-btn");
  const forgotLink = container.querySelector("#ht-forgot-link");

  // Register elements
  const registerForm = container.querySelector("#ht-register-form");
  const regFullNameInput = container.querySelector("#ht-reg-fullname");
  const regEmailInput = container.querySelector("#ht-reg-email");
  const regUsernameInput = container.querySelector("#ht-reg-username");
  const regPasswordInput = container.querySelector("#ht-reg-password");
  const regPwdToggle = container.querySelector("#ht-reg-pwd-toggle");
  const regSubmitBtn = container.querySelector("#ht-register-submit-btn");
  const regErrorBanner = container.querySelector("#ht-register-error");
  const regErrorMsg = container.querySelector("#ht-register-error-msg");
  const regAvatarInput = container.querySelector("#ht-reg-avatar-input");
  const regAvatarThumb = container.querySelector("#ht-reg-avatar-thumb");
  const regAvatarHint = container.querySelector("#ht-reg-avatar-hint");

  let selectedAvatarFile = null;

  // View mode switcher
  function setMode(mode) {
    clearLoginErrors();
    clearRegisterErrors();
    if (mode === "register") {
      loginView.style.display = "none";
      registerView.style.display = "block";
      cardTopBar.textContent = "NEW MEMBER REGISTRATION";
    } else {
      registerView.style.display = "none";
      loginView.style.display = "block";
      cardTopBar.textContent = "MEMBER ENTRY";
    }
  }

  if (initialMode === "register") {
    setMode("register");
  }

  switchToRegisterBtn.addEventListener("click", () => setMode("register"));
  switchToLoginBtn.addEventListener("click", () => setMode("login"));

  // Password visibility toggles
  setupPasswordToggle(loginPasswordInput, loginPwdToggle);
  setupPasswordToggle(regPasswordInput, regPwdToggle);

  function setupPasswordToggle(input, toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      if (input.type === "password") {
        input.type = "text";
        toggleBtn.textContent = "HIDE";
      } else {
        input.type = "password";
        toggleBtn.textContent = "SHOW";
      }
    });
  }

  // Clear errors on input
  function clearLoginErrors() {
    loginErrorBanner.style.display = "none";
    loginErrorMsg.textContent = "";
    loginIdentityInput.classList.remove("ht-input-error");
    loginPasswordInput.classList.remove("ht-input-error");
  }

  function showLoginError(message, targetFields = ["both"]) {
    loginErrorMsg.textContent = message;
    loginErrorBanner.style.display = "flex";
    loginErrorBanner.classList.remove("ht-shake");
    void loginErrorBanner.offsetWidth; // trigger reflow
    loginErrorBanner.classList.add("ht-shake");

    if (targetFields.includes("identity") || targetFields.includes("both")) {
      loginIdentityInput.classList.add("ht-input-error");
    }
    if (targetFields.includes("password") || targetFields.includes("both")) {
      loginPasswordInput.classList.add("ht-input-error");
    }

    // Trigger toast for full feedback
    showToast(message, "error");
  }

  loginIdentityInput.addEventListener("input", clearLoginErrors);
  loginPasswordInput.addEventListener("input", clearLoginErrors);

  function clearRegisterErrors() {
    regErrorBanner.style.display = "none";
    regErrorMsg.textContent = "";
    regFullNameInput.classList.remove("ht-input-error");
    regEmailInput.classList.remove("ht-input-error");
    regUsernameInput.classList.remove("ht-input-error");
    regPasswordInput.classList.remove("ht-input-error");
  }

  function showRegisterError(message, targetField = null) {
    regErrorMsg.textContent = message;
    regErrorBanner.style.display = "flex";
    regErrorBanner.classList.remove("ht-shake");
    void regErrorBanner.offsetWidth;
    regErrorBanner.classList.add("ht-shake");

    if (targetField === "fullName") regFullNameInput.classList.add("ht-input-error");
    if (targetField === "email") regEmailInput.classList.add("ht-input-error");
    if (targetField === "username") regUsernameInput.classList.add("ht-input-error");
    if (targetField === "password") regPasswordInput.classList.add("ht-input-error");

    showToast(message, "error");
  }

  [regFullNameInput, regEmailInput, regUsernameInput, regPasswordInput].forEach((input) => {
    input.addEventListener("input", clearRegisterErrors);
  });

  // Avatar picker
  regFullNameInput.addEventListener("input", () => {
    if (!selectedAvatarFile) {
      const initials = regFullNameInput.value
        .trim()
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "HT";
      regAvatarThumb.textContent = initials;
    }
  });

  regAvatarInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) {
      selectedAvatarFile = file;
      regAvatarHint.textContent = file.name;
      const reader = new FileReader();
      reader.onload = (evt) => {
        regAvatarThumb.innerHTML = `<img src="${evt.target.result}" style="width: 100%; height: 100%; object-fit: cover;" alt="Avatar" />`;
      };
      reader.readAsDataURL(file);
    }
  });

  // LOGIN FORM SUBMISSION
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearLoginErrors();

    const identity = loginIdentityInput.value.trim();
    const password = loginPasswordInput.value;

    if (!identity) {
      showLoginError("Username or email address is required.", ["identity"]);
      loginIdentityInput.focus();
      return;
    }

    if (!password) {
      showLoginError("Password is required.", ["password"]);
      loginPasswordInput.focus();
      return;
    }

    const isEmail = identity.includes("@");
    const credentials = {
      password,
      ...(isEmail ? { email: identity } : { username: identity }),
    };

    loginSubmitBtn.disabled = true;
    const originalText = loginSubmitBtn.textContent;
    loginSubmitBtn.textContent = "Authenticating Member...";

    try {
      const res = await api.login(credentials);
      showToast(`Welcome back, ${res.data.user.fullName || res.data.user.username}!`, "success");
      store.setUser(res.data.user);
      store.setView("home");
    } catch (err) {
      console.warn("Login failed:", err);
      let errMsg = err.message || "Invalid credentials";

      if (errMsg.toLowerCase().includes("invalid credentials") || err.status === 401) {
        errMsg = "Invalid username/email or password. Please double-check your credentials.";
      } else if (errMsg.includes("Username or email is required")) {
        errMsg = "Username or email is required.";
      } else if (errMsg.includes("Password is required")) {
        errMsg = "Password is required.";
      }

      showLoginError(errMsg, ["both"]);
    } finally {
      loginSubmitBtn.disabled = false;
      loginSubmitBtn.textContent = originalText;
    }
  });

  // REGISTER FORM SUBMISSION
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearRegisterErrors();

    const fullName = regFullNameInput.value.trim();
    const email = regEmailInput.value.trim();
    const username = regUsernameInput.value.trim();
    const password = regPasswordInput.value;

    if (!fullName) {
      showRegisterError("Full name is required.", "fullName");
      regFullNameInput.focus();
      return;
    }

    if (!email || !email.includes("@")) {
      showRegisterError("Valid email address is required.", "email");
      regEmailInput.focus();
      return;
    }

    if (!username || username.length < 3) {
      showRegisterError("Username must be at least 3 characters.", "username");
      regUsernameInput.focus();
      return;
    }

    if (!password || password.length < 6) {
      showRegisterError("Password must be at least 6 characters.", "password");
      regPasswordInput.focus();
      return;
    }

    regSubmitBtn.disabled = true;
    regSubmitBtn.textContent = "Creating Account...";

    try {
      let avatarFileToUpload = selectedAvatarFile;
      if (!avatarFileToUpload) {
        avatarFileToUpload = await generateDefaultBrutalistAvatar(fullName || username);
      }

      const formData = new FormData();
      formData.append("fullName", fullName);
      formData.append("email", email);
      formData.append("username", username);
      formData.append("password", password);
      if (avatarFileToUpload) {
        formData.append("avatar", avatarFileToUpload);
      }

      await api.register(formData);
      showToast("Account created successfully! Logging you in...", "success");

      const loginRes = await api.login({ username, password });
      store.setUser(loginRes.data.user);
      store.setView("home");
    } catch (err) {
      console.warn("Registration error:", err);
      let errMsg = err.message || "Registration failed";
      if (errMsg.toLowerCase().includes("exists") || err.status === 409) {
        errMsg = "A user with this email or username already exists.";
      }
      showRegisterError(errMsg, null);
    } finally {
      regSubmitBtn.disabled = false;
      regSubmitBtn.textContent = "Create & Register Account";
    }
  });

  // DEMO 1-CLICK ACCESS
  demoLoginBtn.addEventListener("click", async () => {
    clearLoginErrors();
    demoLoginBtn.disabled = true;
    demoLoginBtn.textContent = "Entering as Demo...";

    const demoUsername = "demo_user";
    const demoPassword = "DemoUser123!";
    const demoEmail = "demo@retrotape.social";
    const demoFullName = "Demo Explorer";

    try {
      const res = await api.login({ username: demoUsername, password: demoPassword });
      showToast("Welcome back, Demo Explorer!", "success");
      store.setUser(res.data.user);
      store.setView("home");
    } catch (err) {
      try {
        const avatarFile = await generateDefaultBrutalistAvatar(demoFullName);
        const formData = new FormData();
        formData.append("fullName", demoFullName);
        formData.append("email", demoEmail);
        formData.append("username", demoUsername);
        formData.append("password", demoPassword);
        if (avatarFile) formData.append("avatar", avatarFile);

        await api.register(formData);
        const loginRes = await api.login({ username: demoUsername, password: demoPassword });
        showToast("Welcome to RetroTape Demo!", "success");
        store.setUser(loginRes.data.user);
        store.setView("home");
      } catch (regErr) {
        console.warn("Demo provision error:", regErr);
        showLoginError("Demo access error: " + (regErr.message || "Unable to log in as demo."), ["both"]);
      }
    } finally {
      demoLoginBtn.disabled = false;
      demoLoginBtn.innerHTML = `<span>⚡ Quick Demo Access (1-Click)</span>`;
    }
  });

  // Helper links
  forgotLink.addEventListener("click", () => {
    showToast("Password Recovery: Use Quick Demo Access or sign up a new member account.", "info", 4500);
  });

  container.querySelector("#ht-footer-terms")?.addEventListener("click", () => {
    showToast("HostTube Terms & Conditions: Sovereign community physical vault standards apply.", "info", 4000);
  });
  container.querySelector("#ht-footer-privacy")?.addEventListener("click", () => {
    showToast("Privacy: Zero tracking, cookie-less session tokens & decentralized data.", "info", 4000);
  });
  container.querySelector("#ht-footer-api")?.addEventListener("click", () => {
    showToast("Media Engine: Cloudinary CDN f_auto, q_auto adaptive compression active.", "info", 4000);
  });
}
