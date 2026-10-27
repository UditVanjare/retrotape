// Account Settings Modal Component

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { showToast } from "../utils/toast.js";

export function initSettingsModal() {
  const modalEl = document.createElement("div");
  modalEl.className = "modal-overlay";
  modalEl.id = "settings-modal";

  modalEl.innerHTML = `
    <div class="modal-dialog">
      <div class="modal-header">
        <h3 class="modal-title">Account &amp; Channel Settings</h3>
        <button class="modal-close-btn" id="settings-modal-close">&times;</button>
      </div>

      <div class="modal-body">
        <!-- Settings Tabs -->
        <div style="display: flex; gap: 8px; margin-bottom: 20px; border-bottom: 1px solid var(--border-subtle); padding-bottom: 12px;">
          <button class="btn btn-secondary btn-sm active" id="stab-profile">Profile Info</button>
          <button class="btn btn-secondary btn-sm" id="stab-assets">Images &amp; Assets</button>
          <button class="btn btn-secondary btn-sm" id="stab-security">Security</button>
        </div>

        <!-- 1. Profile Info Form -->
        <form id="settings-profile-form">
          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input type="text" id="set-fullname" class="form-input" required />
          </div>
          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input type="email" id="set-email" class="form-input" required />
          </div>
          <button type="submit" class="btn btn-primary" id="save-profile-btn" style="width: 100%;">
            Save Profile Info
          </button>
        </form>

        <!-- 2. Avatar & Cover Assets Form -->
        <div id="settings-assets-form" style="display: none;">
          <div class="form-group">
            <label class="form-label">Replace Avatar Image</label>
            <input type="file" id="set-avatar-file" class="form-input" accept="image/*" />
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 4px;">Old avatar is automatically cleaned from Cloudinary</div>
            <button type="button" class="btn btn-secondary btn-sm" id="upload-new-avatar-btn" style="margin-top: 8px;">
              Upload New Avatar
            </button>
          </div>

          <div class="form-group" style="margin-top: 24px; border-top: 1px solid var(--border-subtle); padding-top: 18px;">
            <label class="form-label">Replace Channel Cover Banner</label>
            <input type="file" id="set-cover-file" class="form-input" accept="image/*" />
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 4px;">Old banner is automatically cleaned from Cloudinary</div>
            <button type="button" class="btn btn-secondary btn-sm" id="upload-new-cover-btn" style="margin-top: 8px;">
              Upload New Banner
            </button>
          </div>
        </div>

        <!-- 3. Security Form -->
        <form id="settings-security-form" style="display: none;">
          <div class="form-group">
            <label class="form-label">Current Password *</label>
            <input type="password" id="set-old-password" class="form-input" required />
          </div>
          <div class="form-group">
            <label class="form-label">New Password *</label>
            <input type="password" id="set-new-password" class="form-input" required />
          </div>
          <button type="submit" class="btn btn-primary" id="change-pass-btn" style="width: 100%;">
            Change Password
          </button>
        </form>
      </div>
    </div>
  `;

  document.body.appendChild(modalEl);

  const closeBtn = modalEl.querySelector("#settings-modal-close");
  const stabProfile = modalEl.querySelector("#stab-profile");
  const stabAssets = modalEl.querySelector("#stab-assets");
  const stabSecurity = modalEl.querySelector("#stab-security");

  const formProfile = modalEl.querySelector("#settings-profile-form");
  const formAssets = modalEl.querySelector("#settings-assets-form");
  const formSecurity = modalEl.querySelector("#settings-security-form");

  const closeModal = () => modalEl.classList.remove("open");
  closeBtn.addEventListener("click", closeModal);
  modalEl.addEventListener("click", (e) => {
    if (e.target === modalEl) closeModal();
  });

  window.addEventListener("modal:open-settings", () => {
    const user = store.getState().currentUser;
    if (user) {
      modalEl.querySelector("#set-fullname").value = user.fullName || "";
      modalEl.querySelector("#set-email").value = user.email || "";
    }
    modalEl.classList.add("open");
    showTab("profile");
  });

  function showTab(tab) {
    [stabProfile, stabAssets, stabSecurity].forEach((b) => b.classList.remove("active"));
    formProfile.style.display = "none";
    formAssets.style.display = "none";
    formSecurity.style.display = "none";

    if (tab === "profile") {
      stabProfile.classList.add("active");
      formProfile.style.display = "block";
    } else if (tab === "assets") {
      stabAssets.classList.add("active");
      formAssets.style.display = "block";
    } else if (tab === "security") {
      stabSecurity.classList.add("active");
      formSecurity.style.display = "block";
    }
  }

  stabProfile.addEventListener("click", () => showTab("profile"));
  stabAssets.addEventListener("click", () => showTab("assets"));
  stabSecurity.addEventListener("click", () => showTab("security"));

  // Save profile info
  formProfile.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fullName = modalEl.querySelector("#set-fullname").value.trim();
    const email = modalEl.querySelector("#set-email").value.trim();
    try {
      const updated = await api.updateAccount({ fullName, email });
      store.setUser(updated);
      showToast("Profile details updated successfully", "success");
      closeModal();
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // Upload new avatar
  modalEl.querySelector("#upload-new-avatar-btn")?.addEventListener("click", async () => {
    const file = modalEl.querySelector("#set-avatar-file").files[0];
    if (!file) {
      showToast("Please choose an avatar file", "error");
      return;
    }
    try {
      const updated = await api.updateAvatar(file);
      store.setUser(updated);
      showToast("Avatar replaced and old asset cleaned!", "success");
      closeModal();
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // Upload new cover
  modalEl.querySelector("#upload-new-cover-btn")?.addEventListener("click", async () => {
    const file = modalEl.querySelector("#set-cover-file").files[0];
    if (!file) {
      showToast("Please choose a banner image", "error");
      return;
    }
    try {
      const updated = await api.updateCoverImage(file);
      store.setUser(updated);
      showToast("Cover banner replaced and updated!", "success");
      closeModal();
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // Change password
  formSecurity.addEventListener("submit", async (e) => {
    e.preventDefault();
    const oldPassword = modalEl.querySelector("#set-old-password").value;
    const newPassword = modalEl.querySelector("#set-new-password").value;
    try {
      await api.changePassword(oldPassword, newPassword);
      showToast("Password updated successfully!", "success");
      formSecurity.reset();
      closeModal();
    } catch (err) {
      showToast(err.message || "Failed to change password", "error");
    }
  });
}
