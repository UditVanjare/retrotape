// RetroTape Navigation Component (Sidebar + Archive Topbar)
// Brutalist Retro-Archive Aesthetic matching RetroTape spec

import { store } from "../state/store.js";
import { api } from "../api/client.js";
import { getAvatarUrl, getInitials } from "../utils/formatters.js";
import { showToast } from "../utils/toast.js";

export function renderNavbar(slots) {
  // Support either { sidebarSlot, topbarSlot } or a single container
  let sidebarContainer = slots?.sidebarSlot || document.getElementById("sidebar-slot");
  let topbarContainer = slots?.topbarSlot || document.getElementById("topbar-slot");

  if (!sidebarContainer && slots instanceof HTMLElement) {
    sidebarContainer = slots.querySelector("#sidebar-slot") || slots;
    topbarContainer = slots.querySelector("#topbar-slot");
  }

  const state = store.getState();
  const user = state.currentUser;
  const isAuth = state.isAuthenticated;
  const activeView = state.activeView;

  // 1. RENDER SIDEBAR
  if (sidebarContainer) {
    const navItems = [
      { id: "home", label: "Home", num: "01", path: "/" },
      { id: "explore", label: "Explore", num: "02", path: "/explore" },
      { id: "community", label: "Community", num: "03", path: "/community" },
      { id: "playlists", label: "Playlists", num: "04", path: "/playlists" },
      { id: "library", label: "Library", num: "05", path: "/library" },
    ];

    const isLoggedIn = Boolean(isAuth && user);
    const initials = isLoggedIn ? getInitials(user?.fullName || user?.username || "User") : "";
    const displayName = isLoggedIn ? (user?.fullName || user?.username || "Creator") : "Sign In";
    const subTitle = isLoggedIn ? "Your account" : "Click to sign in";

    const activeCommunity = store.getState().activeCommunity;
    const currentUserId = (user?._id || user?.id)?.toString();
    const ownerId = (activeCommunity?.owner?._id || activeCommunity?.owner)?.toString();
    const isCommunityAdmin = Boolean(
      activeCommunity && isLoggedIn && (
        activeCommunity.isAdmin ||
        activeCommunity.isOwner ||
        (currentUserId && ownerId === currentUserId) ||
        (Array.isArray(activeCommunity.admins) && activeCommunity.admins.some((a) => (a?._id || a)?.toString() === currentUserId))
      )
    );

    if (isCommunityAdmin) {
      navItems.push({
        id: "community-admin",
        label: "Manage Comm",
        num: "06",
        path: "/community-admin",
        isAdmin: true,
      });
    }

    sidebarContainer.innerHTML = `
      <!-- Brand Header -->
      <div class="sidebar-brand-wrap">
        <a href="/" class="sidebar-brand-btn" id="sidebar-brand-logo">
          <div class="brand-play-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#000000">
              <polygon points="6 4 20 12 6 20 6 4"></polygon>
            </svg>
          </div>
          <span class="brand-title">RetroTape</span>
        </a>
        <button class="sidebar-close-btn" id="sidebar-close-btn" aria-label="Close menu">&times;</button>
      </div>

      <!-- Active Scope / Community Context Indicator -->
      <div class="sidebar-context-badge ${activeCommunity ? "is-community" : "is-empty-comm"}">
        ${
          activeCommunity
            ? `
          <div class="context-pill">
            <span class="context-dot"></span>
            <span class="context-type">${activeCommunity.isPrivate ? "🔒 PRIVATE COMM" : "🌐 COMMUNITY"}</span>
          </div>
          <div class="context-comm-name" title="${escapeHtml(activeCommunity.name)}">
            ${escapeHtml(activeCommunity.name)}
          </div>
          <div class="context-comm-sub">${activeCommunity.membersCount || 1} ${(activeCommunity.membersCount || 1) === 1 ? "member" : "members"}</div>
        `
            : `
          <div class="context-pill">
            <span class="context-dot" style="background: #888;"></span>
            <span class="context-type">NO COMMUNITY</span>
          </div>
          <div class="context-comm-name" style="font-size: 0.82rem; color: #888;">
            Not Joined Yet
          </div>
          <button type="button" class="btn-join-comm-sidebar" id="sidebar-find-comm-btn" title="Explore Communities">
            + Join a Community
          </button>
        `
        }
      </div>

      <!-- Nav Links -->
      <nav class="sidebar-nav-list">
        ${navItems
          .map(
            (item) => `
          ${item.isAdmin ? `<div class="sidebar-admin-divider"><span class="sidebar-admin-label">■ COMMUNITY ADMIN</span></div>` : ""}
          <a href="${item.path}" class="sidebar-nav-link ${item.isAdmin ? "admin-nav-item" : ""} ${activeView === item.id ? "active" : ""}" data-nav="${item.id}">
            <span class="nav-text">${item.label}</span>
            <span class="nav-digit">${item.num}</span>
          </a>
        `
          )
          .join("")}
      </nav>

      <!-- Flexible Spacer -->
      <div class="sidebar-flex-spacer"></div>

      <!-- Bottom Sidebar Area -->
      <div class="sidebar-bottom-panel">
        <!-- User Account Widget -->
        <div class="sidebar-user-widget ${isLoggedIn ? "is-auth" : "is-guest"}" id="sidebar-user-trigger" tabindex="0" role="button" aria-haspopup="true">
          <div class="sidebar-user-avatar">
            ${
              isLoggedIn && user?.avatar
                ? `<img src="${user.avatar}" alt="${escapeHtml(displayName)}" class="sidebar-avatar-img" />`
                : isLoggedIn
                ? `<span class="avatar-initials">${initials}</span>`
                : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`
            }
          </div>
          <div class="sidebar-user-text">
            <div class="sidebar-user-name">${escapeHtml(displayName)}</div>
            <div class="sidebar-user-role">${subTitle}</div>
          </div>

          ${
            isLoggedIn
              ? `
            <!-- Brutalist User Menu Dropdown (Visible only for authenticated users) -->
            <div class="sidebar-user-dropdown" id="sidebar-user-dropdown">
              <div class="dropdown-header-name">@${escapeHtml(user?.username || "creator")}</div>
              <a href="/channel/${encodeURIComponent(user?.username || "")}" class="user-drop-item" id="drop-channel-btn">
                <span>Your Profile</span>
              </a>
              <a href="/dashboard" class="user-drop-item" id="drop-studio-btn">
                <span>Creator Studio</span>
              </a>
              <a href="/library" class="user-drop-item" id="drop-library-btn">
                <span>Watch History</span>
              </a>
              <button type="button" class="user-drop-item" id="drop-settings-btn">
                <span>Account Settings</span>
              </button>
              <div class="user-drop-divider"></div>
              <button type="button" class="user-drop-item text-danger" id="drop-logout-btn">
                <span>Log Out</span>
              </button>
            </div>
          `
              : ""
          }
        </div>
      </div>
    `;

    // Sidebar Find Community button click
    sidebarContainer.querySelector("#sidebar-find-comm-btn")?.addEventListener("click", () => {
      const section = document.getElementById("join-communities-section");
      if (section) {
        section.scrollIntoView({ behavior: "smooth" });
      } else {
        window.dispatchEvent(new CustomEvent("modal:open-discover-communities"));
      }
      closeMobileSidebar();
    });

    // Sidebar Event Handlers
    sidebarContainer.querySelector("#sidebar-brand-logo")?.addEventListener("click", (e) => {
      e.preventDefault();
      store.setView("home");
      closeMobileSidebar();
    });

    sidebarContainer.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const target = btn.getAttribute("data-nav");
        store.setView(target);
        closeMobileSidebar();
      });
    });

    sidebarContainer.querySelector("#sidebar-close-btn")?.addEventListener("click", () => {
      closeMobileSidebar();
    });

    // Account Dropdown Toggle or Open Auth Modal
    const userTrigger = sidebarContainer.querySelector("#sidebar-user-trigger");
    const userDropdown = sidebarContainer.querySelector("#sidebar-user-dropdown");

    userTrigger?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!isLoggedIn) {
        window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
        return;
      }
      userDropdown?.classList.toggle("is-open");
    });

    // Keyboard support for Enter key
    userTrigger?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        userTrigger.click();
      }
    });

    document.addEventListener("click", (e) => {
      if (userDropdown && !userTrigger?.contains(e.target)) {
        userDropdown.classList.remove("is-open");
      }
    });

    // Dropdown Actions
    sidebarContainer.querySelector("#drop-channel-btn")?.addEventListener("click", (e) => {
      e.preventDefault();
      userDropdown?.classList.remove("is-open");
      if (user?.username) store.setView("channel", { username: user.username });
      closeMobileSidebar();
    });

    sidebarContainer.querySelector("#drop-studio-btn")?.addEventListener("click", (e) => {
      e.preventDefault();
      userDropdown?.classList.remove("is-open");
      store.setView("dashboard");
      closeMobileSidebar();
    });

    sidebarContainer.querySelector("#drop-library-btn")?.addEventListener("click", (e) => {
      e.preventDefault();
      userDropdown?.classList.remove("is-open");
      store.setView("library");
      closeMobileSidebar();
    });

    sidebarContainer.querySelector("#drop-settings-btn")?.addEventListener("click", () => {
      userDropdown?.classList.remove("is-open");
      window.dispatchEvent(new CustomEvent("modal:open-settings"));
      closeMobileSidebar();
    });

    sidebarContainer.querySelector("#drop-logout-btn")?.addEventListener("click", async () => {
      userDropdown?.classList.remove("is-open");
      await api.logout();
      store.setUser(null);
      showToast("Logged out successfully", "info");
      store.setView("home");
      closeMobileSidebar();
    });

    sidebarContainer.querySelector("#drop-login-btn")?.addEventListener("click", () => {
      userDropdown?.classList.remove("is-open");
      window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
      closeMobileSidebar();
    });

    sidebarContainer.querySelector("#drop-register-btn")?.addEventListener("click", () => {
      userDropdown?.classList.remove("is-open");
      window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "register" } }));
      closeMobileSidebar();
    });
  }

  // 2. RENDER ARCHIVE TOPBAR
  if (topbarContainer) {
    topbarContainer.innerHTML = `
      <!-- Mobile Menu Toggle Button -->
      <button class="mobile-menu-burger" id="mobile-menu-burger" aria-label="Open Archive Menu">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="3" y1="12" x2="21" y2="12"></line>
          <line x1="3" y1="6" x2="21" y2="6"></line>
          <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
      </button>

      <!-- Search Archive Input Box -->
      <div class="archive-search-box">
        <form id="archive-search-form" class="archive-search-form" action="/explore" method="get">
          <span class="archive-search-tagline">SEARCH THE ARCHIVE</span>
          <div class="archive-input-row">
            <input 
              type="text" 
              name="q"
              class="archive-search-field" 
              id="archive-search-input" 
              placeholder="title, tag, uploader" 
              value="${state.searchQuery || ""}" 
              aria-label="Search the archive by title, tag, or creator"
              autocomplete="off" 
              spellcheck="false" 
            />
            ${
              state.searchQuery
                ? `<button type="button" class="archive-clear-btn" id="archive-clear-btn" title="Clear query">&times;</button>`
                : ""
            }
          </div>
        </form>
      </div>

      <!-- Upload Button -->
      <div class="topbar-actions">
        <button class="btn-archive-upload" id="topbar-upload-btn" title="Publish Tape to Archive">
          Upload +
        </button>
      </div>
    `;

    // Topbar Event Handlers
    topbarContainer.querySelector("#mobile-menu-burger")?.addEventListener("click", () => {
      openMobileSidebar();
    });

    const searchForm = topbarContainer.querySelector("#archive-search-form");
    const searchInput = topbarContainer.querySelector("#archive-search-input");
    const clearBtn = topbarContainer.querySelector("#archive-clear-btn");

    searchForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = searchInput.value.trim();
      store.setView("explore", { query: q, tag: "all" });
    });

    clearBtn?.addEventListener("click", () => {
      searchInput.value = "";
      clearBtn.remove();
      store.setView("explore", { query: "", tag: "all" });
      searchInput.focus();
    });

    const uploadBtn = topbarContainer.querySelector("#topbar-upload-btn");
    uploadBtn?.addEventListener("click", () => {
      if (!store.getState().isAuthenticated) {
        window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
        showToast("Please sign in to publish video assets", "info");
        return;
      }
      window.dispatchEvent(new CustomEvent("modal:open-upload"));
    });
  }
}

function openMobileSidebar() {
  document.getElementById("sidebar-slot")?.classList.add("mobile-drawer-open");
  document.body.classList.add("drawer-backdrop-active");
}

function closeMobileSidebar() {
  document.getElementById("sidebar-slot")?.classList.remove("mobile-drawer-open");
  document.body.classList.remove("drawer-backdrop-active");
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
