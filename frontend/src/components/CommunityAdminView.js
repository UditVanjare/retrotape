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
        <button type="button" class="admin-tab-btn" id="tab-admin-tags">
          <span>Tag Bar &amp; Catalog</span>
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
  const tabTags = container.querySelector("#tab-admin-tags");
  const tabSettings = container.querySelector("#tab-admin-settings");

  container.querySelector("#btn-exit-admin")?.addEventListener("click", () => {
    store.setView("community");
  });

  const selectTab = (tabName) => {
    activeTab = tabName;
    [tabRequests, tabInvite, tabMembers, tabTags, tabSettings].forEach((b) => b?.classList.remove("active"));
    if (tabName === "requests") tabRequests?.classList.add("active");
    if (tabName === "invite") tabInvite?.classList.add("active");
    if (tabName === "members") tabMembers?.classList.add("active");
    if (tabName === "tags") tabTags?.classList.add("active");
    if (tabName === "settings") tabSettings?.classList.add("active");
    renderCurrentTab();
  };

  tabRequests?.addEventListener("click", () => selectTab("requests"));
  tabInvite?.addEventListener("click", () => selectTab("invite"));
  tabMembers?.addEventListener("click", () => selectTab("members"));
  tabTags?.addEventListener("click", () => selectTab("tags"));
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
    } else if (activeTab === "tags") {
      await renderTagBarTab();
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

  // 4. Tag Bar & Catalog Customizer Tab
  async function renderTagBarTab() {
    contentSlot.innerHTML = `<div style="text-align: center; padding: 40px; font-family: var(--font-mono); color: #666;">Loading catalog tag matrix...</div>`;

    let popularInVault = [];
    try {
      const tagRes = await api.getPopularTags(comm._id);
      popularInVault = (Array.isArray(tagRes) ? tagRes : tagRes?.tags || []).map((t) => t.tag);
    } catch (e) {
      console.warn("Could not load popular tags:", e);
    }

    const currentCfg = communityDetails.tagBarConfig || {};
    let workingMode = currentCfg.mode || "hybrid";
    let workingMax = Number(currentCfg.maxTags) || 10;
    let workingCustomTags = [...(currentCfg.customTags || [])];
    let workingAudio = currentCfg.showAudioFilter !== false;
    let workingPosts = currentCfg.showPostsFilter !== false;

    function renderTagCustomizerView() {
      // Calculate preview chips
      let previewTags = [];
      if (workingMode === "curated") {
        previewTags = workingCustomTags.slice(0, workingMax);
      } else if (workingMode === "auto") {
        previewTags = popularInVault.slice(0, workingMax);
      } else {
        // hybrid
        const set = new Set(workingCustomTags.map((t) => t.toLowerCase()));
        const others = popularInVault.filter((t) => !set.has(t.toLowerCase()));
        previewTags = [...workingCustomTags, ...others].slice(0, workingMax);
      }

      contentSlot.innerHTML = `
        <div class="admin-tags-tab-wrap">
          <div class="admin-panel-header-row">
            <div>
              <h3 class="admin-panel-title">Catalog Tag Bar Customizer</h3>
              <p class="admin-section-intro">
                Control which tags appear on your community's tape shelf, enforce a sleek single-line limit, and pin curated topics for <strong>${escapeHtml(comm.name)}</strong>.
              </p>
            </div>
          </div>

          <!-- Live Single-Line Tag Bar Preview -->
          <div class="admin-tag-preview-card">
            <div class="admin-tag-preview-header">
              <span class="vault-orange-box"></span>
              <span class="admin-tag-preview-title">LIVE SINGLE-LINE TAG BAR PREVIEW</span>
              <span class="admin-tag-preview-badge">${previewTags.length} / ${workingMax} TAGS VISIBLE</span>
            </div>
            <div class="filter-chips-bar" id="admin-preview-chips-bar" style="border: 2px dashed #000; padding: 12px; background: var(--bg-canvas, #F4F1EA); overflow-x: auto; white-space: nowrap; flex-wrap: nowrap;">
              <button type="button" class="filter-chip-btn active" style="flex-shrink: 0;">All</button>
              ${workingPosts ? `<button type="button" class="filter-chip-btn" style="flex-shrink: 0;">/posts 🖼️</button>` : ""}
              ${workingAudio ? `<button type="button" class="filter-chip-btn" style="flex-shrink: 0;">/songs 🎵</button>` : ""}
              ${
                previewTags.length > 0
                  ? previewTags.map((t) => `<button type="button" class="filter-chip-btn" style="flex-shrink: 0;">/${escapeHtml(t)}</button>`).join("")
                  : `<span style="font-family: var(--font-mono); font-size: 0.8rem; color: #888; padding: 6px 12px;">(No tags configured yet)</span>`
              }
            </div>
          </div>

          <!-- Configuration Form -->
          <form id="admin-tagbar-form" style="margin-top: 28px;">
            <!-- Mode Selection -->
            <div class="form-group">
              <label class="form-label">Tag Bar Display Mode</label>
              <div class="admin-tag-mode-grid">
                <label class="privacy-card ${workingMode === "hybrid" ? "active" : ""}" id="mode-opt-hybrid">
                  <input type="radio" name="tagbar-mode" value="hybrid" ${workingMode === "hybrid" ? "checked" : ""} />
                  <div class="privacy-card-inner">
                    <div class="privacy-card-title">
                      <strong>🎛️ Hybrid Mode (Recommended)</strong>
                    </div>
                    <p class="privacy-card-desc">Your curated pinned tags appear first, followed by active trending tags from uploaded tapes.</p>
                  </div>
                </label>

                <label class="privacy-card ${workingMode === "curated" ? "active" : ""}" id="mode-opt-curated">
                  <input type="radio" name="tagbar-mode" value="curated" ${workingMode === "curated" ? "checked" : ""} />
                  <div class="privacy-card-inner">
                    <div class="privacy-card-title">
                      <strong>📌 Curated Only</strong>
                    </div>
                    <p class="privacy-card-desc">Strictly show only the tags you manually pin in the list below. Ignores other tags.</p>
                  </div>
                </label>

                <label class="privacy-card ${workingMode === "auto" ? "active" : ""}" id="mode-opt-auto">
                  <input type="radio" name="tagbar-mode" value="auto" ${workingMode === "auto" ? "checked" : ""} />
                  <div class="privacy-card-inner">
                    <div class="privacy-card-title">
                      <strong>⚡ Automatic (Trending)</strong>
                    </div>
                    <p class="privacy-card-desc">Automatically populate the single-line bar with the most used tags across your vault.</p>
                  </div>
                </label>
              </div>
            </div>

            <!-- Single-Line Max Tags Limit -->
            <div class="form-group" style="margin-top: 20px;">
              <label class="form-label" for="tagbar-max-limit">
                Single-Line Max Tags Limit: <strong id="tagbar-limit-display" style="color: var(--tape-orange, #FF3E00); font-family: var(--font-mono);">${workingMax}</strong>
              </label>
              <p style="font-size: 0.8rem; color: #666; margin-bottom: 8px;">
                Prevents tag bar clutter by strictly capping how many tag chips appear in the single-line catalog bar.
              </p>
              <div style="display: flex; align-items: center; gap: 12px;">
                <input type="range" id="tagbar-max-range" min="3" max="25" value="${workingMax}" step="1" style="flex: 1;" />
                <input type="number" id="tagbar-max-number" min="3" max="25" value="${workingMax}" class="form-input" style="width: 75px; text-align: center; font-weight: 700;" />
              </div>
            </div>

            <!-- Feature Quick Filters -->
            <div class="form-group" style="margin-top: 20px;">
              <label class="form-label">System Quick Filters</label>
              <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 6px;">
                <label style="display: flex; align-items: center; gap: 10px; font-family: var(--font-mono); font-size: 0.85rem; cursor: pointer;">
                  <input type="checkbox" id="chk-filter-posts" ${workingPosts ? "checked" : ""} />
                  <span>Include <strong>/posts 🖼️</strong> quick filter chip (Photo Captures)</span>
                </label>
                <label style="display: flex; align-items: center; gap: 10px; font-family: var(--font-mono); font-size: 0.85rem; cursor: pointer;">
                  <input type="checkbox" id="chk-filter-audio" ${workingAudio ? "checked" : ""} />
                  <span>Include <strong>/songs 🎵</strong> quick filter chip (Audio Tracks)</span>
                </label>
              </div>
            </div>

            <!-- Curated Pinned Tags Management -->
            <div class="form-group" style="margin-top: 24px; border-top: 1px solid #ddd; padding-top: 20px;">
              <label class="form-label">Pinned / Curated Community Tags</label>
              <p style="font-size: 0.8rem; color: #666; margin-bottom: 12px;">
                Add custom topics for your archive (e.g. <code>wallpaper</code>, <code>anime</code>, <code>mobile</code>, <code>4k</code>).
              </p>

              <!-- Add Tag Input Bar -->
              <div style="display: flex; gap: 8px; margin-bottom: 16px;">
                <input type="text" id="input-new-tag" class="form-input" placeholder="Type tag (e.g. wallpaper or anime)..." style="flex: 1;" />
                <button type="button" class="btn btn-primary" id="btn-add-tag" style="white-space: nowrap;">
                  + Add Tag
                </button>
              </div>

              <!-- Pinned Tags Chips Container -->
              <div class="admin-pinned-tags-list" id="pinned-tags-list">
                ${
                  workingCustomTags.length > 0
                    ? workingCustomTags
                        .map(
                          (tag, idx) => `
                        <span class="admin-pinned-tag-chip">
                          <span class="admin-tag-name">/${escapeHtml(tag)}</span>
                          <button type="button" class="btn-remove-pinned-tag" data-idx="${idx}" title="Remove tag">×</button>
                        </span>
                      `
                        )
                        .join("")
                    : `<span style="font-size: 0.85rem; color: #888; font-family: var(--font-mono);">No pinned tags added yet. Type a tag above to pin it!</span>`
                }
              </div>

              <!-- Trending In Vault Suggestions -->
              ${
                popularInVault.length > 0
                  ? `
                <div style="margin-top: 20px;">
                  <div style="font-family: var(--font-mono); font-size: 0.75rem; font-weight: 700; color: #555; margin-bottom: 8px; text-transform: uppercase;">
                    ⚡ Tags Found in Uploaded Tapes (Click to Pin):
                  </div>
                  <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                    ${popularInVault
                      .filter((t) => !workingCustomTags.includes(t))
                      .map(
                        (t) => `
                        <button type="button" class="btn-suggested-tag" data-tag="${escapeHtml(t)}" style="background: #EAE6DF; border: 1px solid #000; padding: 3px 8px; font-family: var(--font-mono); font-size: 0.78rem; cursor: pointer; border-radius: 2px;">
                          + /${escapeHtml(t)}
                        </button>
                      `
                      )
                      .join("")}
                  </div>
                </div>
              `
                  : ""
              }
            </div>

            <!-- Submit Button -->
            <div style="margin-top: 32px; padding-top: 20px; border-top: 2px solid #000; display: flex; justify-content: flex-end;">
              <button type="submit" class="btn btn-primary" id="btn-save-tagbar">
                Save Tag Bar Settings
              </button>
            </div>
          </form>
        </div>
      `;

      // Event bindings
      const form = contentSlot.querySelector("#admin-tagbar-form");
      const rangeInput = contentSlot.querySelector("#tagbar-max-range");
      const numberInput = contentSlot.querySelector("#tagbar-max-number");
      const limitDisplay = contentSlot.querySelector("#tagbar-limit-display");

      const updateLimit = (val) => {
        const num = Math.max(3, Math.min(25, Number.parseInt(val, 10) || 10));
        workingMax = num;
        rangeInput.value = num;
        numberInput.value = num;
        limitDisplay.textContent = num;
        renderTagCustomizerView();
      };

      rangeInput?.addEventListener("input", (e) => updateLimit(e.target.value));
      numberInput?.addEventListener("change", (e) => updateLimit(e.target.value));

      contentSlot.querySelectorAll('input[name="tagbar-mode"]').forEach((radio) => {
        radio.addEventListener("change", (e) => {
          workingMode = e.target.value;
          renderTagCustomizerView();
        });
      });

      contentSlot.querySelector("#chk-filter-posts")?.addEventListener("change", (e) => {
        workingPosts = e.target.checked;
        renderTagCustomizerView();
      });

      contentSlot.querySelector("#chk-filter-audio")?.addEventListener("change", (e) => {
        workingAudio = e.target.checked;
        renderTagCustomizerView();
      });

      const inputNewTag = contentSlot.querySelector("#input-new-tag");
      const addTag = () => {
        const raw = inputNewTag?.value || "";
        const clean = raw.replace(/^[#/]+/, "").trim().toLowerCase();
        if (clean && !workingCustomTags.includes(clean)) {
          workingCustomTags.push(clean);
          renderTagCustomizerView();
        }
      };

      contentSlot.querySelector("#btn-add-tag")?.addEventListener("click", addTag);
      inputNewTag?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          addTag();
        }
      });

      contentSlot.querySelectorAll(".btn-remove-pinned-tag").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number.parseInt(btn.getAttribute("data-idx"), 10);
          if (!Number.isNaN(idx)) {
            workingCustomTags.splice(idx, 1);
            renderTagCustomizerView();
          }
        });
      });

      contentSlot.querySelectorAll(".btn-suggested-tag").forEach((btn) => {
        btn.addEventListener("click", () => {
          const t = btn.getAttribute("data-tag");
          if (t && !workingCustomTags.includes(t)) {
            workingCustomTags.push(t);
            renderTagCustomizerView();
          }
        });
      });

      form?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const submitBtn = form.querySelector("#btn-save-tagbar");
        try {
          submitBtn.disabled = true;
          submitBtn.textContent = "Saving...";

          const configPayload = {
            mode: workingMode,
            maxTags: workingMax,
            customTags: workingCustomTags,
            showAudioFilter: workingAudio,
            showPostsFilter: workingPosts,
          };

          const updated = await api.updateCommunityTagBar(comm._id, configPayload);
          communityDetails = updated || communityDetails;
          communityDetails.tagBarConfig = configPayload;

          // Bust catalog caches
          if (window.__retrotapeVideoCache) {
            window.__retrotapeVideoCache.clear();
          }

          showToast("Tag bar settings saved successfully!", "success");
          renderTagCustomizerView();
        } catch (err) {
          showToast(err.message || "Failed to save tag bar settings", "error");
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Save Tag Bar Settings";
          }
        }
      });
    }

    renderTagCustomizerView();
  }

  // 5. Community Settings Tab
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
