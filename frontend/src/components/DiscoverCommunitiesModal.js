// Discover & Search Communities Modal
import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { getInitials } from "../utils/formatters.js";
import { showToast } from "../utils/toast.js";

let modalInstance = null;

export function initDiscoverCommunitiesModal() {
  if (modalInstance) return;

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.id = "discover-communities-modal-overlay";

  overlay.innerHTML = `
    <div class="modal-dialog community-modal-dialog discover-modal-dialog">
      <div class="modal-header">
        <div class="modal-header-tag">
          <span class="vault-orange-box"></span>
          <span>COMMUNITY RADAR</span>
        </div>
        <h3 class="modal-title">DISCOVER COMMUNITIES</h3>
        <button type="button" class="modal-close-btn" aria-label="Close modal">&times;</button>
      </div>

      <div class="modal-body discover-modal-body">
        <!-- Search bar & Invite Code Row -->
        <div class="discover-search-row">
          <div class="discover-input-wrap">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              id="discover-search-input"
              class="discover-search-field"
              placeholder="Search communities by name or topic..."
            />
          </div>
        </div>

        <!-- Invite Code Quick Join Box -->
        <div class="discover-invite-box">
          <div class="invite-box-label">HAVE AN INVITE CODE OR LINK?</div>
          <div class="invite-box-row">
            <input
              type="text"
              id="discover-invite-input"
              class="form-input invite-input-field"
              placeholder="e.g. 8f2a41bc90d1 or paste full link"
            />
            <button type="button" class="btn btn-primary btn-sm" id="btn-join-by-invite">
              Join via Invite
            </button>
          </div>
        </div>

        <!-- Results List -->
        <div class="discover-list-container" id="discover-results-list">
          <div style="text-align: center; padding: 40px 0; color: #666; font-family: var(--font-mono);">
            Scanning frequencies for active communities...
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  modalInstance = overlay;

  const closeBtn = overlay.querySelector(".modal-close-btn");
  const searchInput = overlay.querySelector("#discover-search-input");
  const resultsList = overlay.querySelector("#discover-results-list");
  const inviteInput = overlay.querySelector("#discover-invite-input");
  const inviteBtn = overlay.querySelector("#btn-join-by-invite");

  const closeModal = () => overlay.classList.remove("open");
  const openModal = () => {
    overlay.classList.add("open");
    loadCommunities("");
    searchInput.focus();
  };

  closeBtn?.addEventListener("click", closeModal);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal();
  });

  // Debounced search
  let debounceTimer = null;
  searchInput?.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      loadCommunities(searchInput.value.trim());
    }, 250);
  });

  // Join via invite code
  inviteBtn?.addEventListener("click", async () => {
    if (!store.getState().isAuthenticated) {
      window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
      return;
    }

    let code = inviteInput.value.trim();
    if (!code) {
      showToast("Please enter an invite code or link", "error");
      return;
    }

    // Extract code if user pasted a full URL
    if (code.includes("/")) {
      const parts = code.split("/");
      code = parts[parts.length - 1];
    }

    try {
      inviteBtn.disabled = true;
      inviteBtn.textContent = "Joining...";
      const joinedComm = await api.joinCommunityByInvite(code);
      showToast(`Joined "${joinedComm.name}" successfully!`, "success");
      inviteInput.value = "";
      closeModal();
      await store.loadUserCommunities();
      store.setActiveCommunity(joinedComm);
      store.setView("community");
    } catch (e) {
      showToast(e.message || "Failed to join via invite", "error");
    } finally {
      inviteBtn.disabled = false;
      inviteBtn.textContent = "Join via Invite";
    }
  });

  async function loadCommunities(query = "") {
    try {
      const communities = await api.getAllCommunities(query);

      if (!communities || communities.length === 0) {
        resultsList.innerHTML = `
          <div class="comment-empty-dashed-box" style="margin: 20px 0;">
            <h4 class="comment-empty-title">No communities found.</h4>
            <p class="comment-empty-sub">Be the first to forge a community on RetroTape!</p>
          </div>
        `;
        return;
      }

      resultsList.innerHTML = communities
        .map((comm) => {
          const initials = getInitials(comm.name || "C");
          const isMember = comm.isMember;
          const isPending = comm.isPending;
          const isPrivate = comm.isPrivate;

          let actionBtnHtml = "";
          if (isMember) {
            actionBtnHtml = `<button class="btn btn-sm btn-secondary" disabled style="opacity: 0.7;">Joined ✓</button>`;
          } else if (isPending) {
            actionBtnHtml = `<button class="btn btn-sm btn-secondary" disabled style="color: var(--tape-orange);">Pending Approval ⏳</button>`;
          } else if (isPrivate) {
            actionBtnHtml = `<button class="btn btn-sm btn-secondary btn-join-comm" data-comm-id="${comm._id}" data-private="true">Request to Join</button>`;
          } else {
            actionBtnHtml = `<button class="btn btn-sm btn-primary btn-join-comm" data-comm-id="${comm._id}" data-private="false">Join Community</button>`;
          }

          return `
            <div class="discover-comm-card">
              <div class="discover-card-left">
                <div class="discover-comm-avatar">
                  ${
                    comm.avatar
                      ? `<img src="${comm.avatar}" alt="${escapeHtml(comm.name)}" />`
                      : `<span>${initials}</span>`
                  }
                </div>
                <div class="discover-comm-info">
                  <div class="discover-comm-name-row">
                    <span class="discover-comm-name">${escapeHtml(comm.name)}</span>
                    <span class="discover-comm-badge ${isPrivate ? "badge-private" : "badge-public"}">
                      ${isPrivate ? "🔒 PRIVATE" : "🌐 PUBLIC"}
                    </span>
                  </div>
                  <p class="discover-comm-desc">${escapeHtml(comm.description || "No description provided.")}</p>
                  <div class="discover-comm-meta">
                    <span>${comm.membersCount || 1} ${(comm.membersCount || 1) === 1 ? "member" : "members"}</span>
                    <span>•</span>
                    <span>Admin: @${escapeHtml(comm.owner?.username || "creator")}</span>
                  </div>
                </div>
              </div>
              <div class="discover-card-right">
                ${actionBtnHtml}
              </div>
            </div>
          `;
        })
        .join("");

      // Bind join buttons
      resultsList.querySelectorAll(".btn-join-comm").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!store.getState().isAuthenticated) {
            window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
            return;
          }

          const commId = btn.getAttribute("data-comm-id");
          const isPriv = btn.getAttribute("data-private") === "true";

          btn.disabled = true;
          btn.textContent = isPriv ? "Requesting..." : "Joining...";

          try {
            const res = await api.joinCommunity(commId);
            if (res.status === "joined") {
              showToast("Joined community successfully!", "success");
              await store.loadUserCommunities();
              const comm = await api.getCommunityById(commId);
              store.setActiveCommunity(comm);
              closeModal();
              store.setView("community");
            } else if (res.status === "pending") {
              showToast("Join request sent to community admin for approval!", "info");
              loadCommunities(searchInput.value.trim());
            }
          } catch (e) {
            showToast(e.message || "Failed to join community", "error");
            btn.disabled = false;
            btn.textContent = isPriv ? "Request to Join" : "Join Community";
          }
        });
      });
    } catch (err) {
      resultsList.innerHTML = `<p style="color: red; text-align: center;">Error loading communities</p>`;
    }
  }

  window.addEventListener("modal:open-discover-communities", openModal);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
