// Welcome Community Hub Component
// Rendered when a user is not joined at any community.
// Explains about the website, provides interactive community discovery/joining, and shows how to share memories.
// Once a user joins a community, this entire view is hidden.

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { getInitials } from "../utils/formatters.js";
import { showToast } from "../utils/toast.js";

export function renderWelcomeCommunityHub(container) {
  if (!container) return;

  const isAuth = store.getState().isAuthenticated;

  container.innerHTML = `
    <div class="welcome-hub-wrapper">
      <!-- 1. HERO SECTION: ABOUT OUR WEBSITE -->
      <section class="welcome-hero-section" id="about-section">
        <div class="welcome-hero-badge-row">
          <span class="vault-orange-box"></span>
          <span class="welcome-hero-protocol">// RETROTAPE PROTOCOL // SOVEREIGN COMMUNITY VAULTS</span>
        </div>

        <h1 class="welcome-hero-title">
          WHERE MEMORIES LIVE<br />
          <span class="text-orange-glow">IN COMMUNITIES.</span>
        </h1>

        <p class="welcome-hero-lead">
          RetroTape is an authentic physical-analog tape and memory sharing sanctuary. 
          There is no global algorithmic noise or anonymous feed. Every video, audio track, 
          and signal belongs strictly to <strong>sovereign communities</strong>.
        </p>

        <!-- Quick Protocol Highlights -->
        <div class="welcome-stats-strip">
          <div class="welcome-stat-chip">
            <span class="stat-dot"></span>
            <span>100% COMMUNITY-SCOPED MEDIA</span>
          </div>
          <div class="welcome-stat-chip">
            <span class="stat-dot"></span>
            <span>SOVEREIGN VAULTS &amp; ENCLAVES</span>
          </div>
          <div class="welcome-stat-chip">
            <span class="stat-dot"></span>
            <span>AUTHENTIC PHYSICAL VHS &amp; AUDIO TAPES</span>
          </div>
          <div class="welcome-stat-chip">
            <span class="stat-dot"></span>
            <span>MICRO-SIGNALS &amp; BROADCASTS</span>
          </div>
        </div>

        <!-- 3 Feature Pillars: About, Join, Share -->
        <div class="welcome-pillars-grid">
          <div class="welcome-pillar-card">
            <div class="pillar-card-num">01 // PLATFORM</div>
            <div class="pillar-card-icon">📼</div>
            <h3 class="pillar-card-title">About Our Website</h3>
            <p class="pillar-card-desc">
              RetroTape turns digital media into nostalgic physical artifacts. Video tapes play with authentic 
              CRT scanlines and tracking textures, while songs spin on custom retro turntable decks. 
              Everything is curated by communities—not algorithms.
            </p>
            <div class="pillar-footer-tag">ANALOG CULTURE // RETRO SOVEREIGNTY</div>
          </div>

          <div class="welcome-pillar-card active-pillar">
            <div class="pillar-card-num">02 // BELONGING</div>
            <div class="pillar-card-icon">🌐</div>
            <h3 class="pillar-card-title">Join Communities</h3>
            <p class="pillar-card-desc">
              Communities are the beating heart of RetroTape. Join public archives for creative niches, 
              or request access to private, invite-only vaults for your inner circle. Once you join, your personalized 
              shelves and signals unlock instantly.
            </p>
            <button type="button" class="pillar-card-btn" id="hero-jump-join-btn">
              Explore Communities &darr;
            </button>
          </div>

          <div class="welcome-pillar-card">
            <div class="pillar-card-num">03 // ARCHIVE</div>
            <div class="pillar-card-icon">📡</div>
            <h3 class="pillar-card-title">Share Memories</h3>
            <p class="pillar-card-desc">
              Publish video and audio tapes directly to your community shelves. Transmit real-time Cyber Whisper 
              signals, participate in polls, assemble collective mixtapes, and preserve moments that last.
            </p>
            <button type="button" class="pillar-card-btn-outline" id="hero-jump-share-btn">
              Learn How to Share &darr;
            </button>
          </div>
        </div>
      </section>

      <!-- 2. JOIN COMMUNITIES SECTION -->
      <section class="welcome-section welcome-join-section" id="join-communities-section">
        <div class="section-header-box">
          <div class="comments-component-tag">
            <span class="vault-orange-box"></span>
            <span>COMMUNITY RADAR</span>
          </div>
          <div class="section-title-row">
            <div>
              <h2 class="welcome-section-title">JOIN A COMMUNITY TO ENTER</h2>
              <p class="welcome-section-sub">
                Select a community below to unlock its tape archives and signals. Once joined, this welcome guide will automatically close.
              </p>
            </div>
            <button type="button" class="btn btn-primary" id="welcome-btn-create-comm">
              + Forge New Community
            </button>
          </div>
        </div>

        <!-- Filter & Search Bar Row -->
        <div class="welcome-controls-bar">
          <div class="welcome-search-wrap">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              id="welcome-comm-search"
              class="welcome-search-input"
              placeholder="Search communities by name or topic..."
              autocomplete="off"
            />
          </div>

          <div class="welcome-filter-chips">
            <button type="button" class="filter-chip active" data-filter="all">All Vaults</button>
            <button type="button" class="filter-chip" data-filter="public">🌐 Public</button>
            <button type="button" class="filter-chip" data-filter="private">🔒 Private</button>
          </div>
        </div>

        <!-- Quick Invite Code Box -->
        <div class="welcome-invite-bar">
          <div class="invite-bar-icon">🔑</div>
          <div class="invite-bar-content">
            <span class="invite-bar-title">HAVE A PRIVATE INVITE CODE OR LINK?</span>
            <span class="invite-bar-sub">Instantly unlock and join private community vaults using an invite code.</span>
          </div>
          <div class="invite-bar-action">
            <input
              type="text"
              id="welcome-invite-code-input"
              class="welcome-invite-input"
              placeholder="e.g. 7c91a0b3 or paste link"
            />
            <button type="button" class="btn btn-secondary btn-sm" id="welcome-btn-invite-join">
              Join via Code
            </button>
          </div>
        </div>

        <!-- Dynamic Communities Grid -->
        <div class="welcome-communities-grid" id="welcome-communities-grid">
          <div class="welcome-loading-box">
            <div class="pulse-dot"></div>
            <span>SCANNING RADAR FREQUENCIES FOR ACTIVE COMMUNITIES...</span>
          </div>
        </div>
      </section>

      <!-- 3. SHARE MEMORIES SECTION -->
      <section class="welcome-section welcome-share-section" id="share-memories-section">
        <div class="section-header-box">
          <div class="comments-component-tag">
            <span class="vault-orange-box"></span>
            <span>MEMORY SHARING PROTOCOL</span>
          </div>
          <h2 class="welcome-section-title">HOW TO SHARE MEMORIES</h2>
          <p class="welcome-section-sub">
            Capture, digitize, and broadcast your moments into permanent magnetic community archives.
          </p>
        </div>

        <div class="welcome-steps-grid">
          <!-- Step 1 -->
          <div class="welcome-step-card">
            <div class="step-num-badge">STEP 01</div>
            <div class="step-art-box tape-art-vhs">
              <div class="vhs-label-tag">VHS // FORMAT</div>
              <div class="vhs-rec-dot">● REC</div>
              <div class="vhs-label-lines">
                <span></span><span></span><span></span>
              </div>
            </div>
            <h3 class="step-title">Join or Forge a Community</h3>
            <p class="step-desc">
              All memories live inside a community enclave. Join public interest vaults or create a private group 
              for friends, colleagues, or creative projects.
            </p>
          </div>

          <!-- Step 2 -->
          <div class="welcome-step-card">
            <div class="step-num-badge">STEP 02</div>
            <div class="step-art-box tape-art-cassette">
              <div class="cassette-reel reel-left"></div>
              <div class="cassette-window">
                <span class="cassette-center-tape"></span>
              </div>
              <div class="cassette-reel reel-right"></div>
            </div>
            <h3 class="step-title">Digitize Video &amp; Audio Tapes</h3>
            <p class="step-desc">
              Upload your raw home videos, film cuts, music demos, or podcasts. Choose custom cover art, 
              assign tags, and catalog your tape on the community shelf.
            </p>
          </div>

          <!-- Step 3 -->
          <div class="welcome-step-card">
            <div class="step-num-badge">STEP 03</div>
            <div class="step-art-box tape-art-signal">
              <div class="signal-wave-line"></div>
              <div class="signal-freq-text">BROADCAST // 98.4 MHz</div>
            </div>
            <h3 class="step-title">Transmit Signals &amp; Whispers</h3>
            <p class="step-desc">
              Broadcast real-time cyber whisper signals, post memory photographs, reply to fellow members, 
              and spin analog audio on the interactive turntable deck.
            </p>
          </div>
        </div>

        <!-- Big Bottom CTA Banner -->
        <div class="welcome-cta-banner">
          <div class="cta-banner-content">
            <h3 class="cta-banner-title">READY TO ARCHIVE YOUR MOMENTS?</h3>
            <p class="cta-banner-desc">
              Join an active community now to unlock the full tape catalog, signals feed, and personal library.
            </p>
          </div>
          <div class="cta-banner-buttons">
            <button type="button" class="btn btn-primary" id="cta-join-now-btn">
              Join a Community &uarr;
            </button>
            <button type="button" class="btn btn-secondary" id="cta-create-now-btn">
              + Forge New Community
            </button>
            ${
              !isAuth
                ? `<button type="button" class="btn btn-tape-outline" id="cta-auth-btn" style="color: #fff; border-color: #fff;">Sign In / Register</button>`
                : ""
            }
          </div>
        </div>
      </section>
    </div>
  `;

  // Bind Smooth Scroll Buttons
  container.querySelector("#hero-jump-join-btn")?.addEventListener("click", () => {
    container.querySelector("#join-communities-section")?.scrollIntoView({ behavior: "smooth" });
  });

  container.querySelector("#hero-jump-share-btn")?.addEventListener("click", () => {
    container.querySelector("#share-memories-section")?.scrollIntoView({ behavior: "smooth" });
  });

  container.querySelector("#cta-join-now-btn")?.addEventListener("click", () => {
    container.querySelector("#join-communities-section")?.scrollIntoView({ behavior: "smooth" });
  });

  // Bind Create Community Modals
  container.querySelector("#welcome-btn-create-comm")?.addEventListener("click", () => {
    if (!store.getState().isAuthenticated) {
      window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
      showToast("Please sign in to forge a community", "info");
      return;
    }
    window.dispatchEvent(new CustomEvent("modal:open-create-community"));
  });

  container.querySelector("#cta-create-now-btn")?.addEventListener("click", () => {
    if (!store.getState().isAuthenticated) {
      window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
      showToast("Please sign in to forge a community", "info");
      return;
    }
    window.dispatchEvent(new CustomEvent("modal:open-create-community"));
  });

  container.querySelector("#cta-auth-btn")?.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
  });

  // Setup Invite Code Join
  const inviteInput = container.querySelector("#welcome-invite-code-input");
  const inviteBtn = container.querySelector("#welcome-btn-invite-join");

  inviteBtn?.addEventListener("click", async () => {
    if (!store.getState().isAuthenticated) {
      window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
      showToast("Please sign in to join communities", "info");
      return;
    }

    let code = inviteInput.value.trim();
    if (!code) {
      showToast("Please enter an invite code or link", "error");
      return;
    }

    if (code.includes("/")) {
      const parts = code.split("/");
      code = parts[parts.length - 1];
    }

    try {
      inviteBtn.disabled = true;
      inviteBtn.textContent = "Joining...";
      const joinedComm = await api.joinCommunityByInvite(code);
      showToast(`Joined "${joinedComm.name}" successfully!`, "success");
      await store.loadUserCommunities();
      store.setActiveCommunity(joinedComm);
      store.setView("home");
    } catch (e) {
      showToast(e.message || "Failed to join via invite code", "error");
    } finally {
      inviteBtn.disabled = false;
      inviteBtn.textContent = "Join via Code";
    }
  });

  // Setup Community Radar Grid & Filters
  const commsGrid = container.querySelector("#welcome-communities-grid");
  const searchInput = container.querySelector("#welcome-comm-search");
  const filterChips = container.querySelectorAll(".filter-chip");
  let activeFilter = "all";
  let cachedCommunities = [];

  filterChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      filterChips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      activeFilter = chip.getAttribute("data-filter");
      renderFilteredCommunities();
    });
  });

  let debounceTimer = null;
  searchInput?.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      loadCommunitiesList(searchInput.value.trim());
    }, 250);
  });

  async function loadCommunitiesList(q = "") {
    try {
      commsGrid.innerHTML = `
        <div class="welcome-loading-box">
          <div class="pulse-dot"></div>
          <span>SCANNING RADAR FREQUENCIES...</span>
        </div>
      `;
      const data = await api.getAllCommunities(q);
      cachedCommunities = data || [];
      renderFilteredCommunities();
    } catch (err) {
      commsGrid.innerHTML = `
        <div class="comment-empty-dashed-box" style="margin: 20px 0; width: 100%;">
          <h4 class="comment-empty-title">Radar Scan Offline</h4>
          <p class="comment-empty-sub">Unable to connect to community frequency. Please check your backend connection.</p>
        </div>
      `;
    }
  }

  function renderFilteredCommunities() {
    let list = cachedCommunities;
    if (activeFilter === "public") {
      list = list.filter((c) => !c.isPrivate);
    } else if (activeFilter === "private") {
      list = list.filter((c) => c.isPrivate);
    }

    if (!list || list.length === 0) {
      commsGrid.innerHTML = `
        <div class="welcome-empty-communities">
          <div class="empty-status-tag">NO COMMUNITIES FOUND</div>
          <h3 class="empty-title">NO VAULTS ON THIS FREQUENCY</h3>
          <p class="empty-desc">
            ${
              cachedCommunities.length === 0
                ? "Be the first pioneer to create a community vault on RetroTape!"
                : "No communities match your active search or filter."
            }
          </p>
          <button type="button" class="btn btn-primary" id="welcome-empty-forge-btn">
            + Forge the First Community
          </button>
        </div>
      `;
      commsGrid.querySelector("#welcome-empty-forge-btn")?.addEventListener("click", () => {
        if (!store.getState().isAuthenticated) {
          window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
          return;
        }
        window.dispatchEvent(new CustomEvent("modal:open-create-community"));
      });
      return;
    }

    commsGrid.innerHTML = list
      .map((comm) => {
        const initials = getInitials(comm.name || "C");
        const isMember = comm.isMember;
        const isPending = comm.isPending;
        const isPrivate = comm.isPrivate;

        let actionBtn = "";
        if (isMember) {
          actionBtn = `<button class="btn btn-sm btn-secondary" disabled style="opacity: 0.7;">Joined ✓</button>`;
        } else if (isPending) {
          actionBtn = `<button class="btn btn-sm btn-secondary" disabled style="color: var(--tape-orange);">Pending Approval ⏳</button>`;
        } else if (isPrivate) {
          actionBtn = `<button class="btn btn-sm btn-secondary btn-join-hub-comm" data-comm-id="${comm._id}" data-private="true">Request to Join</button>`;
        } else {
          actionBtn = `<button class="btn btn-sm btn-primary btn-join-hub-comm" data-comm-id="${comm._id}" data-private="false">Join Community &rarr;</button>`;
        }

        return `
          <div class="welcome-comm-card">
            <div class="welcome-comm-top">
              <div class="welcome-comm-avatar">
                ${
                  comm.avatar
                    ? `<img src="${comm.avatar}" alt="${escapeHtml(comm.name)}" />`
                    : `<span>${initials}</span>`
                }
              </div>
              <div class="welcome-comm-meta">
                <span class="welcome-comm-badge ${isPrivate ? "badge-private" : "badge-public"}">
                  ${isPrivate ? "🔒 PRIVATE" : "🌐 PUBLIC"}
                </span>
                <span class="welcome-comm-members">
                  ${comm.membersCount || 1} ${(comm.membersCount || 1) === 1 ? "member" : "members"}
                </span>
              </div>
            </div>

            <h3 class="welcome-comm-name" title="${escapeHtml(comm.name)}">
              ${escapeHtml(comm.name)}
            </h3>

            <p class="welcome-comm-desc">
              ${escapeHtml(comm.description || "A sovereign memory enclave on RetroTape.")}
            </p>

            <div class="welcome-comm-footer">
              <span class="welcome-comm-admin">
                Admin: @${escapeHtml(comm.owner?.username || "creator")}
              </span>
              <div class="welcome-comm-actions">
                ${actionBtn}
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    // Bind Join buttons on cards
    commsGrid.querySelectorAll(".btn-join-hub-comm").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!store.getState().isAuthenticated) {
          window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
          showToast("Please sign in to join communities and share memories", "info");
          return;
        }

        const commId = btn.getAttribute("data-comm-id");
        const isPriv = btn.getAttribute("data-private") === "true";

        btn.disabled = true;
        btn.textContent = isPriv ? "Requesting..." : "Joining...";

        try {
          const res = await api.joinCommunity(commId);
          if (res.status === "joined") {
            const targetComm = cachedCommunities.find((c) => c._id === commId);
            showToast(`Joined "${targetComm?.name || "Community"}"! Unlocking vault...`, "success");
            await store.loadUserCommunities();
            const comm = await api.getCommunityById(commId);
            store.setActiveCommunity(comm);
            store.setView("home");
          } else if (res.status === "pending") {
            showToast("Join request submitted to admin for approval!", "info");
            btn.textContent = "Pending Approval ⏳";
            btn.classList.remove("btn-primary");
            btn.classList.add("btn-secondary");
          }
        } catch (e) {
          showToast(e.message || "Failed to join community", "error");
          btn.disabled = false;
          btn.textContent = isPriv ? "Request to Join" : "Join Community →";
        }
      });
    });
  }

  // Initial load of communities
  loadCommunitiesList("");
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
