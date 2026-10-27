// Discord-style Far-Left Community Switcher Rail Component
// Allows switching between communities, creating new communities, and discovering public/private communities.

import { store } from "../state/store.js";
import { getInitials } from "../utils/formatters.js";

export function renderCommunityRail(container) {
  if (!container) return;

  const state = store.getState();
  const activeCommId = state.activeCommunityId; // null = Global
  const userComms = state.userCommunities || [];
  const isAuth = state.isAuthenticated;

  container.className = "site-community-rail";
  container.setAttribute("aria-label", "Community Switcher");

  container.innerHTML = `
    <!-- Top: RetroTape Home / Logo -->
    <div class="rail-item-wrapper ${!activeCommId ? "active" : ""}" id="rail-btn-brand-home" title="RetroTape Home">
      <div class="rail-pill-indicator"></div>
      <button type="button" class="rail-btn rail-btn-global" aria-label="RetroTape Home">
        <svg width="22" height="22" viewBox="0 0 100 100">
          <rect width="100" height="100" rx="14" fill="#FF3E00"/>
          <polygon points="36,25 76,50 36,75" fill="#000000"/>
        </svg>
      </button>
      <div class="rail-tooltip">RetroTape Home</div>
    </div>

    <div class="rail-divider"></div>

    <!-- Joined Communities List -->
    <div class="rail-list-scroll">
      ${userComms
        .map((comm) => {
          const isActive = comm._id === activeCommId;
          const initials = getInitials(comm.name || "C");
          const hasPending = comm.isAdmin && comm.pendingRequestsCount > 0;

          return `
            <div class="rail-item-wrapper ${isActive ? "active" : ""}" data-comm-id="${comm._id}" title="${escapeHtml(comm.name)}">
              <div class="rail-pill-indicator"></div>
              <button type="button" class="rail-btn rail-btn-community ${comm.isPrivate ? "is-private" : ""}" aria-label="${escapeHtml(comm.name)}">
                ${
                  comm.avatar
                    ? `<img src="${comm.avatar}" alt="${escapeHtml(comm.name)}" class="rail-avatar-img" />`
                    : `<span class="rail-avatar-initials">${initials}</span>`
                }
                ${
                  hasPending
                    ? `<span class="rail-badge-dot" title="${comm.pendingRequestsCount} join requests"></span>`
                    : ""
                }
              </button>
              <div class="rail-tooltip">${escapeHtml(comm.name)} ${comm.isPrivate ? "🔒" : ""}</div>
            </div>
          `;
        })
        .join("")}
    </div>

    <!-- Action Buttons: Create (+) & Discover (Explore) -->
    <div class="rail-actions-group">
      <div class="rail-item-wrapper action-item" id="rail-btn-create" title="Create Community">
        <div class="rail-pill-indicator"></div>
        <button type="button" class="rail-btn rail-btn-action rail-btn-add" aria-label="Create Community">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </button>
        <div class="rail-tooltip">Create Community</div>
      </div>

      <div class="rail-item-wrapper action-item" id="rail-btn-discover" title="Discover Communities">
        <div class="rail-pill-indicator"></div>
        <button type="button" class="rail-btn rail-btn-action rail-btn-search" aria-label="Discover Communities">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </button>
        <div class="rail-tooltip">Discover Communities</div>
      </div>
    </div>
  `;

  // Click on Brand Home
  container.querySelector("#rail-btn-brand-home")?.addEventListener("click", () => {
    store.setView("home");
  });

  // Click on Specific Community
  container.querySelectorAll("[data-comm-id]").forEach((el) => {
    el.addEventListener("click", () => {
      const commId = el.getAttribute("data-comm-id");
      const targetComm = userComms.find((c) => c._id === commId);
      if (targetComm) {
        store.setActiveCommunity(targetComm);
        store.setView("home");
      }
    });
  });

  // Click Create Community
  container.querySelector("#rail-btn-create")?.addEventListener("click", () => {
    if (!isAuth) {
      window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
      return;
    }
    window.dispatchEvent(new CustomEvent("modal:open-create-community"));
  });

  // Click Discover Communities
  container.querySelector("#rail-btn-discover")?.addEventListener("click", () => {
    const sec = document.getElementById("join-communities-section");
    if (sec) {
      sec.scrollIntoView({ behavior: "smooth" });
    } else {
      window.dispatchEvent(new CustomEvent("modal:open-discover-communities"));
    }
  });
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
