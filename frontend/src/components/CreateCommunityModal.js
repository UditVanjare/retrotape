// Create Community Modal (Brutalist Dark Theme)
import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { showToast } from "../utils/toast.js";

let modalInstance = null;

export function initCreateCommunityModal() {
  if (modalInstance) return;

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.id = "create-community-modal-overlay";

  overlay.innerHTML = `
    <div class="modal-dialog community-modal-dialog">
      <div class="modal-header">
        <div class="modal-header-tag">
          <span class="vault-orange-box"></span>
          <span>COMMUNITY FORGE</span>
        </div>
        <h3 class="modal-title">CREATE A COMMUNITY</h3>
        <button type="button" class="modal-close-btn" aria-label="Close modal">&times;</button>
      </div>

      <form id="create-community-form" class="modal-body community-form-body">
        <!-- Community Avatar Picker -->
        <div class="form-group community-avatar-upload-group">
          <label class="form-label">Community Avatar (Optional)</label>
          <div class="community-avatar-picker-wrap">
            <div class="community-avatar-preview" id="create-comm-avatar-preview">
              <span id="create-comm-avatar-initials">CF</span>
              <img id="create-comm-avatar-img" src="" alt="Preview" style="display: none;" />
            </div>
            <div class="community-avatar-input-side">
              <input type="file" id="create-comm-avatar-input" accept="image/*" class="form-input-file" />
              <p class="form-hint">Upload a 1:1 square icon or emblem (PNG, JPG, WebP)</p>
            </div>
          </div>
        </div>

        <!-- Community Name -->
        <div class="form-group">
          <label class="form-label" for="create-comm-name">Community Name *</label>
          <input
            type="text"
            id="create-comm-name"
            class="form-input"
            placeholder="e.g. Cyberpunk Synth Lounge, Code Hackers"
            required
            maxlength="60"
          />
        </div>

        <!-- Description -->
        <div class="form-group">
          <label class="form-label" for="create-comm-desc">Description</label>
          <textarea
            id="create-comm-desc"
            class="form-textarea"
            rows="3"
            placeholder="Briefly describe what your community broadcasts and creates..."
            maxlength="280"
          ></textarea>
        </div>

        <!-- Privacy Selector -->
        <div class="form-group">
          <label class="form-label">Privacy Level</label>
          <div class="community-privacy-cards">
            <label class="privacy-card active" id="label-privacy-public">
              <input type="radio" name="comm-privacy" value="false" checked />
              <div class="privacy-card-inner">
                <div class="privacy-card-title">
                  <span class="privacy-icon">🌐</span>
                  <strong>Public Community</strong>
                </div>
                <p class="privacy-card-desc">Anyone can view, join, and post signals immediately.</p>
              </div>
            </label>

            <label class="privacy-card" id="label-privacy-private">
              <input type="radio" name="comm-privacy" value="true" />
              <div class="privacy-card-inner">
                <div class="privacy-card-title">
                  <span class="privacy-icon">🔒</span>
                  <strong>Private Community</strong>
                </div>
                <p class="privacy-card-desc">Users must submit a join request for admin approval or use an invite link.</p>
              </div>
            </label>
          </div>
        </div>

        <div class="modal-footer" style="padding: 16px 0 0 0; border-top: 2px solid #000; margin-top: 16px; display: flex; justify-content: flex-end; gap: 12px;">
          <button type="button" class="btn btn-secondary" id="create-comm-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" id="create-comm-submit-btn">
            Create Community
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(overlay);
  modalInstance = overlay;

  const closeBtn = overlay.querySelector(".modal-close-btn");
  const cancelBtn = overlay.querySelector("#create-comm-cancel-btn");
  const form = overlay.querySelector("#create-community-form");
  const fileInput = overlay.querySelector("#create-comm-avatar-input");
  const previewImg = overlay.querySelector("#create-comm-avatar-img");
  const previewInitials = overlay.querySelector("#create-comm-avatar-initials");
  const nameInput = overlay.querySelector("#create-comm-name");
  const submitBtn = overlay.querySelector("#create-comm-submit-btn");

  const privacyCards = overlay.querySelectorAll(".privacy-card");
  privacyCards.forEach((card) => {
    card.addEventListener("click", () => {
      privacyCards.forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
    });
  });

  const closeModal = () => {
    overlay.classList.remove("open");
    form.reset();
    previewImg.style.display = "none";
    previewImg.src = "";
    previewInitials.style.display = "block";
    previewInitials.textContent = "CF";
    privacyCards.forEach((c) => c.classList.remove("active"));
    overlay.querySelector("#label-privacy-public")?.classList.add("active");
  };

  const openModal = () => {
    overlay.classList.add("open");
    nameInput.focus();
  };

  closeBtn?.addEventListener("click", closeModal);
  cancelBtn?.addEventListener("click", closeModal);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal();
  });

  // Name input updates initials preview
  nameInput?.addEventListener("input", () => {
    if (!previewImg.src || previewImg.style.display === "none") {
      const val = nameInput.value.trim();
      previewInitials.textContent = val ? val.slice(0, 2).toUpperCase() : "CF";
    }
  });

  // Avatar file picker
  fileInput?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        previewImg.src = evt.target.result;
        previewImg.style.display = "block";
        previewInitials.style.display = "none";
      };
      reader.readAsDataURL(file);
    } else {
      previewImg.style.display = "none";
      previewInitials.style.display = "block";
    }
  });

  // Form submit
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const desc = overlay.querySelector("#create-comm-desc").value.trim();
    const isPrivate = overlay.querySelector('input[name="comm-privacy"]:checked').value === "true";
    const avatarFile = fileInput.files?.[0];

    if (!name) {
      showToast("Please enter a community name", "error");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Forging Community...";

    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("description", desc);
      formData.append("isPrivate", isPrivate ? "true" : "false");
      if (avatarFile) {
        formData.append("avatar", avatarFile);
      }

      const newComm = await api.createCommunity(formData);
      showToast(`Community "${name}" created successfully!`, "success");
      closeModal();

      await store.loadUserCommunities();
      store.setActiveCommunity(newComm);
      store.setView("community");
    } catch (err) {
      showToast(err.message || "Failed to create community", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Create Community";
    }
  });

  window.addEventListener("modal:open-create-community", openModal);
}
