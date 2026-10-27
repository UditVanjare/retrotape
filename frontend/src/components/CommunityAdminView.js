// Community Admin View
// Dedicated control panel for community creators/admins to manage join requests, members, invite links, and settings.

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { getInitials, formatTimeAgo } from "../utils/formatters.js";
import { showToast } from "../utils/toast.js";

export async function renderCommunityAdminView(container) {
  const state = store.getState();
  const comm = state.activeCommunity;

  if (!comm) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 60px 20px; text-align: center;">
        <h3>No Community Selected</h3>
        <p>Select a community you manage from the far-left rail.</p>
        <button class="btn btn-primary" id="btn-admin-go-discover">Discover Communities</button>
      </div>
    `;
    container.querySelector("#btn-admin-go-discover")?.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("modal:open-discover-communities"));
    });
    return;
  }

  // Verify Admin permissions
  const currentUser = state.currentUser;
  const currentUserId = currentUser?._id || currentUser?.id;
  const isOwner = comm.owner?._id === currentUserId || comm.owner === currentUserId || comm.isOwner;
  const isAdmin = comm.isAdmin || isOwner;

  if (!isAdmin) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 60px 20px; text-align: center;">
        <h3 style="color: var(--tape-orange);">Access Denied</h3>
        <p>You do not have administrative permissions for <strong>${escapeHtml(comm.name)}</strong>.</p>
        <button class="btn btn-secondary" id="btn-admin-back-comm">Return to Community</button>
      </div>
    `;
    container.querySelector("#btn-admin-back-comm")?.addEventListener("click", () => store.setView("community"));
    return;
  }

  let activeTab = "requests"; // "requests" | "invite" | "members" | "settings"

  container.innerHTML = `
    <div class="admin-control-matrix">
      <!-- Admin Header -->
      <div class="admin-matrix-header">
        <div>
          <div class="comments-component-tag">
            <span class="vault-orange-box"></span>
            <span>COMMUNITY CONTROL MATRIX</span>
          </div>
          <h1 class="admin-matrix-title">
            MANAGE ${escapeHtml(comm.name)}
          </h1>
          <div class="admin-matrix-subtitle">
            ${comm.isPrivate ? "🔒 PRIVATE ARCHIVE" : "🌐 PUBLIC COMMUNITY"} • CREATOR CONTROL CENTER
          </div>
        </div>

        <button type="button" class="btn btn-secondary btn-sm" id="btn-exit-admin">
          ← Back to Signals Feed
        </button>
      </div>

      <!-- Admin Tabs -->
      <div class="admin-tabs-row" role="tablist">
        <button type="button" class="admin-tab-btn active" id="tab-admin-requests">
          <span>Join Requests</span>
          <span class="admin-tab-badge" id="badge-pending-count">0</span>
        </button>
        <button type="button" class="admin-tab-btn" id="tab-admin-invite">
          <span>Invite Link &amp; Sharing</span>
        </button>
        <button type="button" class="admin-tab-btn" id="tab-admin-members">
          <span>Members Directory</span>
        </button>
        <button type="button" class="admin-tab-btn" id="tab-admin-settings">
          <span>Community Settings</span>
        </button>
      </div>

      <!-- Tab Content Slot -->
      <div class="admin-tab-content-card" id="admin-tab-content-slot">
        <!-- Rendered dynamically -->
      </div>
    </div>
  `;

  const contentSlot = container.querySelector("#admin-tab-content-slot");
  const badgeCount = container.querySelector("#badge-pending-count");
  const tabRequests = container.querySelector("#tab-admin-requests");
  const tabInvite = container.querySelector("#tab-admin-invite");
  const tabMembers = container.querySelector("#tab-admin-members");
  const tabSettings = container.querySelector("#tab-admin-settings");

  container.querySelector("#btn-exit-admin")?.addEventListener("click", () => {
    store.setView("community");
  });

  const selectTab = (tabName) => {
    activeTab = tabName;
    [tabRequests, tabInvite, tabMembers, tabSettings].forEach((b) => b.classList.remove("active"));
    if (tabName === "requests") tabRequests.classList.add("active");
    if (tabName === "invite") tabInvite.classList.add("active");
    if (tabName === "members") tabMembers.classList.add("active");
    if (tabName === "settings") tabSettings.classList.add("active");
    renderCurrentTab();
  };

  tabRequests?.addEventListener("click", () => selectTab("requests"));
  tabInvite?.addEventListener("click", () => selectTab("invite"));
  tabMembers?.addEventListener("click", () => selectTab("members"));
  tabSettings?.addEventListener("click", () => selectTab("settings"));

  // Fetch initial details to get inviteCode and requests
  let communityDetails = comm;
  try {
    communityDetails = await api.getCommunityById(comm._id);
  } catch (e) {
    console.warn("Could not load fresh community details:", e);
  }

  async function renderCurrentTab() {
    if (activeTab === "requests") {
      await renderJoinRequests();
    } else if (activeTab === "invite") {
      renderInviteTab();
    } else if (activeTab === "members") {
      await renderMembersTab();
    } else if (activeTab === "settings") {
      renderSettingsTab();
    }
  }

  // 1. Join Requests Tab
  async function renderJoinRequests() {
    contentSlot.innerHTML = `<div style="text-align: center; padding: 40px; font-family: var(--font-mono); color: #666;">Checking incoming signals...</div>`;
    try {
      const requests = await api.getCommunityRequests(comm._id);
      badgeCount.textContent = requests?.length || 0;

      if (!requests || requests.length === 0) {
        contentSlot.innerHTML = `
          <div class="comment-empty-dashed-box" style="margin: 20px 0;">
            <h4 class="comment-empty-title">All frequencies clear.</h4>
            <p class="comment-empty-sub">There are no pending join requests awaiting your approval.</p>
          </div>
        `;
        return;
      }

      contentSlot.innerHTML = `
        <div class="admin-requests-list">
          <p class="admin-section-intro">
            Review users requesting access to <strong>${escapeHtml(comm.name)}</strong>. Approved members can immediately broadcast signals and participate.
          </p>
          <div class="requests-grid">
            ${requests
              .map((req) => {
                const user = req.user || {};
                const initials = getInitials(user.fullName || user.username || "User");
                const timeAgo = formatTimeAgo(req.createdAt);

                return `
                  <div class="admin-request-card" data-req-id="${req._id}">
                    <div class="admin-req-user-info">
                      <div class="admin-user-avatar">
                        ${
                          user.avatar
                            ? `<img src="${user.avatar}" alt="${escapeHtml(user.fullName || user.username)}" />`
                            : `<span>${initials}</span>`
                        }
                      </div>
                      <div>
                        <div class="admin-user-name">${escapeHtml(user.fullName || user.username || "Unknown")}</div>
                        <div class="admin-user-handle">@${escapeHtml(user.username || "user")} • Requested ${timeAgo}</div>
                      </div>
                    </div>

                    <div class="admin-req-actions">
                      <button type="button" class="btn btn-sm btn-secondary btn-reject-req" data-req-id="${req._id}">
                        Reject
                      </button>
                      <button type="button" class="btn btn-sm btn-primary btn-approve-req" data-req-id="${req._id}">
                        Approve Access ✓
                      </button>
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>
      `;

      // Bind approve / reject buttons
      contentSlot.querySelectorAll(".btn-approve-req").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const reqId = btn.getAttribute("data-req-id");
          try {
            btn.disabled = true;
            btn.textContent = "Approving...";
            await api.handleCommunityRequest(comm._id, reqId, "approve");
            showToast("User access approved!", "success");
            renderJoinRequests();
          } catch (e) {
            showToast(e.message || "Failed to approve request", "error");
            btn.disabled = false;
            btn.textContent = "Approve Access ✓";
          }
        });
      });

      contentSlot.querySelectorAll(".btn-reject-req").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const reqId = btn.getAttribute("data-req-id");
          try {
            btn.disabled = true;
            await api.handleCommunityRequest(comm._id, reqId, "reject");
            showToast("Request rejected", "info");
            renderJoinRequests();
          } catch (e) {
            showToast(e.message || "Failed to reject request", "error");
            btn.disabled = false;
          }
        });
      });
    } catch (e) {
      contentSlot.innerHTML = `<p style="color: red; text-align: center;">Error loading join requests</p>`;
    }
  }

  // 2. Shareable Invite Link Tab
  function renderInviteTab() {
    const inviteCode = communityDetails.inviteCode || "code";
    const fullInviteUrl = `${window.location.origin}/join/${inviteCode}`;

    contentSlot.innerHTML = `
      <div class="admin-invite-tab-wrap">
        <h3 class="admin-panel-title">Shareable Invite Link</h3>
        <p class="admin-section-intro">
          Anyone with this invite link can bypass join approvals and immediately become a member of <strong>${escapeHtml(comm.name)}</strong>.
        </p>

        <div class="invite-display-card">
          <div class="form-group">
            <label class="form-label">Full Invite URL</label>
            <div class="invite-copy-group">
              <input type="text" readonly class="form-input" value="${fullInviteUrl}" id="invite-url-field" />
              <button type="button" class="btn btn-primary" id="btn-copy-invite-url">Copy Link</button>
            </div>
          </div>

          <div class="form-group" style="margin-top: 16px;">
            <label class="form-label">Direct Invite Code</label>
            <div class="invite-copy-group">
              <input type="text" readonly class="form-input" value="${inviteCode}" id="invite-code-field" style="font-family: var(--font-mono); font-weight: 700; letter-spacing: 0.1em;" />
              <button type="button" class="btn btn-secondary" id="btn-copy-invite-code">Copy Code</button>
            </div>
          </div>
        </div>
      </div>
    `;

    contentSlot.querySelector("#btn-copy-invite-url")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(fullInviteUrl);
      showToast("Invite link copied to clipboard!", "success");
    });

    contentSlot.querySelector("#btn-copy-invite-code")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(inviteCode);
      showToast("Invite code copied to clipboard!", "success");
    });
  }

  // 3. Members Directory Tab
  async function renderMembersTab() {
    contentSlot.innerHTML = `<div style="text-align: center; padding: 40px; font-family: var(--font-mono); color: #666;">Loading members roster...</div>`;
    try {
      const members = await api.getCommunityMembers(comm._id);

      contentSlot.innerHTML = `
        <div class="admin-members-tab-wrap">
          <div class="admin-panel-header-row">
            <h3 class="admin-panel-title">Roster (${members.length} Members)</h3>
          </div>

          <div class="admin-members-table-wrap">
            <table class="admin-members-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Role</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${members
                  .map((m) => {
                    const initials = getInitials(m.fullName || m.username || "Member");
                    const isOwnerMember = m.isOwner;
                    const isAdminMember = m.isAdmin;

                    return `
                      <tr>
                        <td>
                          <div class="member-td-user">
                            <div class="admin-user-avatar">
                              ${
                                m.avatar
                                  ? `<img src="${m.avatar}" alt="${escapeHtml(m.fullName || m.username)}" />`
                                  : `<span>${initials}</span>`
                              }
                            </div>
                            <div>
                              <div class="admin-user-name">${escapeHtml(m.fullName || m.username)}</div>
                              <div class="admin-user-handle">@${escapeHtml(m.username)}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span class="member-role-badge ${isOwnerMember ? "badge-owner" : isAdminMember ? "badge-admin" : "badge-member"}">
                            ${isOwnerMember ? "CREATOR / OWNER" : isAdminMember ? "ADMIN" : "MEMBER"}
                          </span>
                        </td>
                        <td>
                          ${
                            isOwnerMember
                              ? `<span style="color: #666; font-size: 0.75rem; font-family: var(--font-mono);">Owner protected</span>`
                              : `
                            <button type="button" class="btn btn-sm btn-secondary btn-remove-member" data-member-id="${m._id}">
                              Remove
                            </button>
                          `
                          }
                        </td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;

      contentSlot.querySelectorAll(".btn-remove-member").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!confirm("Are you sure you want to remove this member from the community?")) return;
          const mId = btn.getAttribute("data-member-id");
          try {
            await api.removeCommunityMember(comm._id, mId);
            showToast("Member removed from community", "info");
            renderMembersTab();
          } catch (e) {
            showToast(e.message || "Failed to remove member", "error");
          }
        });
      });
    } catch (e) {
      contentSlot.innerHTML = `<p style="color: red; text-align: center;">Error loading members</p>`;
    }
  }

  // 4. Community Settings Tab
  function renderSettingsTab() {
    contentSlot.innerHTML = `
      <div class="admin-settings-tab-wrap">
        <h3 class="admin-panel-title">Community Parameters</h3>
        <form id="admin-settings-form">
          <div class="form-group">
            <label class="form-label" for="setting-comm-name">Community Name</label>
            <input type="text" id="setting-comm-name" class="form-input" value="${escapeHtml(communityDetails.name)}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="setting-comm-desc">Description</label>
            <textarea id="setting-comm-desc" class="form-textarea" rows="3">${escapeHtml(communityDetails.description || "")}</textarea>
          </div>

          <div class="form-group">
            <label class="form-label">Privacy Mode</label>
            <div class="community-privacy-cards">
              <label class="privacy-card ${!communityDetails.isPrivate ? "active" : ""}" id="setting-privacy-public">
                <input type="radio" name="setting-privacy" value="false" ${!communityDetails.isPrivate ? "checked" : ""} />
                <div class="privacy-card-inner">
                  <div class="privacy-card-title">
                    <span class="privacy-icon">🌐</span>
                    <strong>Public Community</strong>
                  </div>
                  <p class="privacy-card-desc">Anyone can view, join, and post signals.</p>
                </div>
              </label>

              <label class="privacy-card ${communityDetails.isPrivate ? "active" : ""}" id="setting-privacy-private">
                <input type="radio" name="setting-privacy" value="true" ${communityDetails.isPrivate ? "checked" : ""} />
                <div class="privacy-card-inner">
                  <div class="privacy-card-title">
                    <span class="privacy-icon">🔒</span>
                    <strong>Private Community</strong>
                  </div>
                  <p class="privacy-card-desc">Users must submit a join request or use an invite link.</p>
                </div>
              </label>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Replace Avatar Icon (Optional)</label>
            <input type="file" id="setting-comm-avatar" accept="image/*" class="form-input-file" />
          </div>

          <button type="submit" class="btn btn-primary" id="btn-save-settings" style="margin-top: 14px;">
            Save Community Parameters
          </button>
        </form>

        ${
          isOwner
            ? `
          <div class="danger-zone-box" style="margin-top: 40px; border: 2px dashed #FF3E00; padding: 20px; background: rgba(255, 62, 0, 0.05);">
            <h4 style="color: #FF3E00; margin-bottom: 6px; font-family: var(--font-sans); font-weight: 800;">DANGER ZONE: DELETE COMMUNITY</h4>
            <p style="font-size: 0.85rem; color: #555; margin-bottom: 14px;">
              Permanently disband this community and remove all signals broadcasted within it. This action cannot be undone.
            </p>
            <button type="button" class="btn btn-secondary" id="btn-delete-community" style="border-color: #FF3E00; color: #FF3E00;">
              Delete Community Forever
            </button>
          </div>
        `
            : ""
        }
      </div>
    `;

    const form = contentSlot.querySelector("#admin-settings-form");
    const privCards = contentSlot.querySelectorAll(".privacy-card");
    privCards.forEach((card) => {
      card.addEventListener("click", () => {
        privCards.forEach((c) => c.classList.remove("active"));
        card.classList.add("active");
      });
    });

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = contentSlot.querySelector("#setting-comm-name").value.trim();
      const description = contentSlot.querySelector("#setting-comm-desc").value.trim();
      const isPrivate = contentSlot.querySelector('input[name="setting-privacy"]:checked').value === "true";
      const avatarFile = contentSlot.querySelector("#setting-comm-avatar").files?.[0];

      try {
        const formData = new FormData();
        formData.append("name", name);
        formData.append("description", description);
        formData.append("isPrivate", isPrivate ? "true" : "false");
        if (avatarFile) formData.append("avatar", avatarFile);

        const updated = await api.updateCommunity(comm._id, formData);
        showToast("Community parameters updated!", "success");
        await store.loadUserCommunities();
        store.setActiveCommunity(updated);
        communityDetails = updated;
      } catch (err) {
        showToast(err.message || "Failed to update community", "error");
      }
    });

    contentSlot.querySelector("#btn-delete-community")?.addEventListener("click", async () => {
      if (!confirm(`Are you absolutely sure you want to delete "${comm.name}"? This cannot be undone.`)) return;
      try {
        await api.deleteCommunity(comm._id);
        showToast("Community deleted successfully", "success");
        await store.loadUserCommunities();
        store.setActiveCommunity(null);
        store.setView("home");
      } catch (err) {
        showToast(err.message || "Failed to delete community", "error");
      }
    });
  }

  // Initial tab render
  renderCurrentTab();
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
