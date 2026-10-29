// User Vault / Library View Component
// Redesigned to exact Brutalist Vault specification

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { formatDuration, formatViews, getThumbnailUrl } from "../utils/formatters.js";
import { showToast } from "../utils/toast.js";

export async function renderLibraryView(container) {
  const isAuth = store.getState().isAuthenticated;
  const user = store.getState().currentUser;

  if (!isAuth) {
    container.innerHTML = `
      <div class="library-page-container">
        <!-- Header -->
        <div class="library-header-section">
          <div class="library-vault-tag">
            <span class="vault-orange-box"></span>
            <span>USER VAULT</span>
          </div>
          <h1 class="library-hero-title">
            YOUR PERSONAL<br />LIBRARY
          </h1>
        </div>

        <!-- Main Card -->
        <div class="library-main-card" style="max-width: 720px; margin-top: 24px;">
          <div class="library-card-topbar">
            <span class="library-card-tape-count">ACCESS RESTRICTED // CASSETTE VAULT</span>
          </div>
          <div class="library-empty-box">
            <div class="empty-tape-artwork" style="margin: 0 auto 16px;">
              <img src="/retro-empty-tape.svg" alt="Sign in required" />
            </div>
            <h3 class="library-empty-title">Sign in to Access Your Vault</h3>
            <p class="library-empty-desc">Authenticate to manage your personal watch history, watch later tape queue, and liked video collection.</p>
            <button class="lib-action-btn lib-btn-orange" id="lib-auth-btn">Sign In to Vault</button>
          </div>
        </div>
      </div>
    `;

    container.querySelector("#lib-auth-btn")?.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
    });
    return;
  }

  let showCommunityOnly = false;

  function filterByCommunity(videos) {
    if (!Array.isArray(videos)) return [];
    if (showCommunityOnly && activeCommId) {
      return videos.filter((v) => {
        const vidCommId = (v.community?._id || v.community)?.toString();
        return vidCommId === activeCommId;
      });
    }
    return videos;
  }

  function renderScopeBarHtml() {
    return `
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: ${showCommunityOnly && activeComm ? "var(--tape-orange)" : "#000"};"></span>
        <span>SCOPE: <strong>${showCommunityOnly && activeComm ? escapeHtml(activeComm.name).toUpperCase() : "ALL COMMUNITY VAULTS"}</strong></span>
      </div>
      ${
        activeComm
          ? `
        <button type="button" id="lib-toggle-scope-btn" style="background: ${showCommunityOnly ? "var(--tape-orange)" : "#fff"}; color: #000; border: 1.5px solid #000; font-family: var(--font-mono); font-size: 0.72rem; font-weight: 700; padding: 4px 10px; cursor: pointer; box-shadow: 2px 2px 0px #000;">
          ${showCommunityOnly ? `Showing: ${escapeHtml(activeComm.name)} (Click for All)` : `Filter to ${escapeHtml(activeComm.name)}`}
        </button>
      `
          : `<span style="color: var(--text-muted); font-size: 0.72rem;">Showing all tapes across your account</span>`
      }
    `;
  }

  container.innerHTML = `
    <div class="library-page-container">
      <!-- Header Section -->
      <div class="library-header-section">
        <div class="library-vault-tag">
          <span class="vault-orange-box"></span>
          <span>USER VAULT</span>
        </div>
        <h1 class="library-hero-title">
          YOUR PERSONAL<br />LIBRARY
        </h1>
      </div>

      <!-- Community Scope Bar -->
      <div class="library-scope-bar" id="lib-scope-bar-el" style="background: #f4f4f1; border: var(--border-thick); padding: 8px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-family: var(--font-mono); font-size: 0.78rem; margin-bottom: 24px;">
        ${renderScopeBarHtml()}
      </div>

      <!-- Main Two-Column Layout -->
      <div class="library-layout-grid">
        <!-- Left Column: Tabs & Main Card -->
        <div class="library-left-col">
          <!-- Connected Brutalist Tabs Bar (Watch History, Watch Later, Liked Videos) -->
          <div class="library-tabs-bar" role="tablist">
            <button class="library-tab-btn active" id="tab-history" role="tab" aria-selected="true">Watch History</button>
            <button class="library-tab-btn" id="tab-watchlater" role="tab" aria-selected="false">Watch Later</button>
            <button class="library-tab-btn" id="tab-liked" role="tab" aria-selected="false">Liked Videos</button>
          </div>

          <!-- Main Card Box -->
          <div class="library-main-card">
            <!-- Topbar with tape counter & action -->
            <div class="library-card-topbar">
              <span class="library-card-tape-count" id="lib-tape-count-label">WATCH HISTORY — 0 TAPES</span>
              <button class="lib-topbar-btn" id="lib-card-topbar-btn">Clear history</button>
            </div>

            <!-- Tape List Area -->
            <div id="library-tape-list-area">
              <div style="padding: 60px; text-align: center;">
                <div class="pulse-dot" style="margin: 0 auto;"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Column: Vault Summary Box -->
        <aside class="library-summary-card" aria-label="Vault Summary">
          <div class="vault-summary-header">VAULT SUMMARY</div>
          <div class="vault-summary-divider"></div>

          <div class="vault-summary-huge-num" id="vault-summary-num">0</div>
          <div class="vault-summary-subtitle" id="vault-summary-sub">tapes in your watch history</div>

          <div class="vault-summary-divider"></div>

          <div class="vault-summary-metric-row">
            <span>Total runtime</span>
            <span class="metric-val" id="vault-summary-runtime">0:00</span>
          </div>

          <div class="vault-summary-divider"></div>

          <div class="vault-summary-metric-row">
            <span>Most viewed</span>
            <span class="metric-val" id="vault-summary-mostviewed">—</span>
          </div>
        </aside>
      </div>
    </div>
  `;

  // Element Selectors
  const tabHistory = container.querySelector("#tab-history");
  const tabWatchLater = container.querySelector("#tab-watchlater");
  const tabLiked = container.querySelector("#tab-liked");
  const tapeListArea = container.querySelector("#library-tape-list-area");
  const tapeCountLabel = container.querySelector("#lib-tape-count-label");
  const cardTopbarBtn = container.querySelector("#lib-card-topbar-btn");

  const summaryNum = container.querySelector("#vault-summary-num");
  const summarySub = container.querySelector("#vault-summary-sub");
  const summaryRuntime = container.querySelector("#vault-summary-runtime");
  const summaryMostViewed = container.querySelector("#vault-summary-mostviewed");

  function setActiveTab(tabName) {
    currentTab = tabName;
    [tabHistory, tabWatchLater, tabLiked].forEach((btn) => {
      btn.classList.remove("active");
      btn.setAttribute("aria-selected", "false");
    });

    if (tabName === "history") {
      tabHistory.classList.add("active");
      tabHistory.setAttribute("aria-selected", "true");
      cardTopbarBtn.style.display = "inline-block";
      cardTopbarBtn.textContent = "Clear history";
    } else if (tabName === "watchlater") {
      tabWatchLater.classList.add("active");
      tabWatchLater.setAttribute("aria-selected", "true");
      cardTopbarBtn.style.display = "inline-block";
      cardTopbarBtn.textContent = "Play queue →";
    } else if (tabName === "liked") {
      tabLiked.classList.add("active");
      tabLiked.setAttribute("aria-selected", "true");
      cardTopbarBtn.style.display = "none";
    }
  }

  function updateVaultSummary(videos, subtitleText) {
    const count = videos ? videos.length : 0;
    summaryNum.textContent = count;
    summarySub.textContent = subtitleText;

    // Total runtime
    let totalSeconds = 0;
    for (const v of videos) {
      const dur = Number(v.duration) || 0;
      totalSeconds += dur;
    }
    summaryRuntime.textContent = formatRuntime(totalSeconds);

    // Most viewed
    summaryMostViewed.textContent = getMostViewedTitle(videos);
    summaryMostViewed.title = summaryMostViewed.textContent;
  }

  function renderVideosList(videos, options = {}) {
    currentVideos = videos || [];
    const count = currentVideos.length;

    tapeCountLabel.textContent = `${options.tapeLabel} — ${count} ${count === 1 ? "TAPE" : "TAPES"}`;
    updateVaultSummary(currentVideos, options.summarySubText);

    if (count === 0) {
      tapeListArea.innerHTML = `
        <div class="library-empty-box">
          <div class="empty-tape-artwork" style="margin: 0 auto 16px;">
            <img src="/retro-empty-tape.svg" alt="Empty Vault" />
          </div>
          <h3 class="library-empty-title">${options.emptyTitle}</h3>
          <p class="library-empty-desc">${options.emptyDesc}</p>
          <button class="lib-action-btn lib-btn-orange" id="lib-browse-empty-btn">Browse Archive</button>
        </div>
      `;
      tapeListArea.querySelector("#lib-browse-empty-btn")?.addEventListener("click", () => {
        store.setView("explore");
      });
      return;
    }

    tapeListArea.innerHTML = `
      <div class="library-tape-rows-container">
        ${currentVideos
          .map((video, idx) => {
            const indexStr = String(idx + 1).padStart(2, "0");
            const thumbUrl = getThumbnailUrl(video.thumbnail);
            const durationStr = formatDuration(video.duration || 0);
            const channelName = video.owner?.fullName || video.owner?.username || "Creator";
            const channelUser = video.owner?.username || "";
            const viewsStr = formatViews(video.views || 0);

            return `
              <div class="library-item-row" data-video-id="${video._id}">
                <!-- Row Number 01, 02... -->
                <div class="library-item-index">${indexStr}</div>

                <!-- Video Thumbnail Box -->
                <div class="library-item-thumb-box" data-action="watch" data-video-id="${video._id}">
                  ${
                    video.thumbnail
                      ? `<img src="${thumbUrl}" alt="${escapeHtml(video.title)}" class="library-item-thumb-img" />`
                      : `<div style="width: 100%; height: 100%;"></div>`
                  }
                  <div class="library-item-duration">${durationStr}</div>
                </div>

                <!-- Video Details -->
                <div class="library-item-details">
                  <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
                    ${
                      video.community?.name
                        ? `<span style="font-family: var(--font-mono); font-size: 0.68rem; font-weight: 800; background: var(--tape-orange); color: #000; padding: 1px 6px; border: 1px solid #000;">${escapeHtml(video.community.name)}</span>`
                        : ""
                    }
                  </div>
                  <h4 class="library-item-title" data-action="watch" data-video-id="${video._id}" title="${escapeHtml(video.title)}">
                    ${escapeHtml(video.title)}
                  </h4>
                  <div class="library-item-channel" data-action="channel" data-username="${escapeHtml(channelUser)}">
                    ${escapeHtml(channelName)}
                  </div>
                  <div class="library-item-views">${viewsStr}</div>
                </div>

                <!-- Action Buttons -->
                <div class="library-item-actions">
                  <button class="lib-action-btn lib-btn-orange" data-action="watch" data-video-id="${video._id}">
                    Watch again
                  </button>
                  <button class="lib-action-btn lib-btn-white" data-action="remove" data-video-id="${video._id}">
                    Remove
                  </button>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;

    // Click handler delegation
    tapeListArea.querySelectorAll("[data-action]").forEach((el) => {
      el.addEventListener("click", async (e) => {
        e.stopPropagation();
        const action = el.getAttribute("data-action");
        const videoId = el.getAttribute("data-video-id");
        const username = el.getAttribute("data-username");

        if (action === "watch" && videoId) {
          store.setView("watch", { videoId });
        } else if (action === "channel" && username) {
          store.setView("channel", { username });
        } else if (action === "remove" && videoId) {
          await handleRemoveItem(videoId);
        }
      });
    });
  }

  // 1. Load Watch History
  async function loadWatchHistory() {
    setActiveTab("history");
    tapeListArea.innerHTML = `<div style="padding: 60px; text-align: center;"><div class="pulse-dot" style="margin: 0 auto;"></div></div>`;

    try {
      const history = await api.getWatchHistory(showCommunityOnly && activeCommId ? activeCommId : undefined);
      const filtered = filterByCommunity(history || []);
      renderVideosList(filtered, {
        tapeLabel: "WATCH HISTORY",
        summarySubText: showCommunityOnly && activeComm ? `tapes in ${activeComm.name} history` : "tapes in your watch history",
        emptyTitle: showCommunityOnly && activeComm ? `No Watch History in ${activeComm.name}` : "No Watch History",
        emptyDesc: showCommunityOnly && activeComm
          ? `Tapes you watch in ${escapeHtml(activeComm.name)} will automatically be catalogued here.`
          : "Tapes you watch on RetroTape will automatically be catalogued here for future playback.",
      });
    } catch (err) {
      tapeListArea.innerHTML = `<div class="library-empty-box"><p style="color: var(--text-muted); font-family: var(--font-mono);">Failed to retrieve watch history archive.</p></div>`;
    }
  }

  // 2. Load Watch Later
  async function loadWatchLater() {
    setActiveTab("watchlater");
    tapeListArea.innerHTML = `<div style="padding: 60px; text-align: center;"><div class="pulse-dot" style="margin: 0 auto;"></div></div>`;

    try {
      const playlists = await api.getUserPlaylists(user._id);
      const wl = (playlists || []).find((p) => p.name.toLowerCase() === "watch later");
      const rawVideos = wl?.videos || [];
      const filtered = filterByCommunity(rawVideos);

      renderVideosList(filtered, {
        tapeLabel: "WATCH LATER",
        summarySubText: showCommunityOnly && activeComm ? `tapes in ${activeComm.name} queue` : "tapes in your watch later queue",
        emptyTitle: showCommunityOnly && activeComm ? `Watch Later Queue Empty in ${activeComm.name}` : "Watch Later Queue is Empty",
        emptyDesc: showCommunityOnly && activeComm
          ? `Queue broadcasts from ${escapeHtml(activeComm.name)} to enjoy them later.`
          : "Queue interesting broadcasts while exploring so you can enjoy them when you have time.",
      });
    } catch (err) {
      tapeListArea.innerHTML = `<div class="library-empty-box"><p style="color: var(--text-muted); font-family: var(--font-mono);">Failed to retrieve watch later queue.</p></div>`;
    }
  }

  // 3. Load Liked Videos
  async function loadLikedVideos() {
    setActiveTab("liked");
    tapeListArea.innerHTML = `<div style="padding: 60px; text-align: center;"><div class="pulse-dot" style="margin: 0 auto;"></div></div>`;

    try {
      const liked = await api.getLikedVideos(showCommunityOnly && activeCommId ? activeCommId : undefined);
      const filtered = filterByCommunity(liked || []);
      renderVideosList(filtered, {
        tapeLabel: "LIKED VIDEOS",
        summarySubText: showCommunityOnly && activeComm ? `liked tapes in ${activeComm.name}` : "tapes in your liked collection",
        emptyTitle: showCommunityOnly && activeComm ? `No Liked Videos in ${activeComm.name}` : "No Liked Videos",
        emptyDesc: showCommunityOnly && activeComm
          ? `Like tapes in ${escapeHtml(activeComm.name)} to save them into your vault collection.`
          : "Like your favorite streams to save them into your permanent vault collection.",
      });
    } catch (err) {
      tapeListArea.innerHTML = `<div class="library-empty-box"><p style="color: var(--text-muted); font-family: var(--font-mono);">Failed to retrieve liked videos collection.</p></div>`;
    }
  }

  // Remove handler
  async function handleRemoveItem(videoId) {
    if (currentTab === "history") {
      try {
        await api.removeFromWatchHistory(videoId);
        showToast("Removed tape from watch history", "info");
        currentVideos = currentVideos.filter((v) => v._id !== videoId);
        renderVideosList(currentVideos, {
          tapeLabel: "WATCH HISTORY",
          summarySubText: activeComm ? `tapes in ${activeComm.name} history` : "tapes in your watch history",
          emptyTitle: activeComm ? `No Watch History in ${activeComm.name}` : "No Watch History",
          emptyDesc: activeComm
            ? `Tapes you watch in ${escapeHtml(activeComm.name)} will automatically be catalogued here.`
            : "Tapes you watch on RetroTape will automatically be catalogued here for future playback.",
        });
      } catch (e) {
        showToast("Failed to remove from history", "error");
      }
    } else if (currentTab === "watchlater") {
      try {
        const playlists = await api.getUserPlaylists(user._id);
        const wl = (playlists || []).find((p) => p.name.toLowerCase() === "watch later");
        if (wl?._id) {
          await api.removeVideoFromPlaylist(wl._id, videoId);
          showToast("Removed from Watch Later queue", "info");
          currentVideos = currentVideos.filter((v) => v._id !== videoId);
          renderVideosList(currentVideos, {
            tapeLabel: "WATCH LATER",
            summarySubText: activeComm ? `tapes in ${activeComm.name} queue` : "tapes in your watch later queue",
            emptyTitle: activeComm ? `Watch Later Queue Empty in ${activeComm.name}` : "Watch Later Queue is Empty",
            emptyDesc: activeComm
              ? `Queue broadcasts from ${escapeHtml(activeComm.name)} to enjoy them later.`
              : "Queue interesting broadcasts while exploring so you can enjoy them when you have time.",
          });
        }
      } catch (e) {
        showToast("Failed to remove from Watch Later", "error");
      }
    } else if (currentTab === "liked") {
      try {
        await api.toggleVideoLike(videoId);
        showToast("Removed tape from Liked Videos", "info");
        currentVideos = currentVideos.filter((v) => v._id !== videoId);
        renderVideosList(currentVideos, {
          tapeLabel: "LIKED VIDEOS",
          summarySubText: activeComm ? `liked tapes in ${activeComm.name}` : "tapes in your liked collection",
          emptyTitle: activeComm ? `No Liked Videos in ${activeComm.name}` : "No Liked Videos",
          emptyDesc: activeComm
            ? `Like tapes in ${escapeHtml(activeComm.name)} to save them into your vault collection.`
            : "Like your favorite streams to save them into your permanent vault collection.",
        });
      } catch (e) {
        showToast("Failed to remove like", "error");
      }
    }
  }

  // Card Topbar Action Handler
  cardTopbarBtn.addEventListener("click", async () => {
    if (currentTab === "history") {
      if (currentVideos.length === 0) return;
      if (!confirm("Are you sure you want to clear your entire watch history?")) return;
      try {
        await api.clearWatchHistory();
        showToast("Watch history cleared", "info");
        loadWatchHistory();
      } catch (e) {
        showToast("Failed to clear watch history", "error");
      }
    } else if (currentTab === "watchlater") {
      if (currentVideos.length > 0 && currentVideos[0]?._id) {
        store.setView("watch", { videoId: currentVideos[0]._id });
      }
    }
  });

  // Tab click listeners
  tabHistory.addEventListener("click", loadWatchHistory);
  tabWatchLater.addEventListener("click", loadWatchLater);
  tabLiked.addEventListener("click", loadLikedVideos);

  function updateScopeBar() {
    const scopeBarEl = container.querySelector("#lib-scope-bar-el");
    if (scopeBarEl) {
      scopeBarEl.innerHTML = renderScopeBarHtml();
      scopeBarEl.querySelector("#lib-toggle-scope-btn")?.addEventListener("click", () => {
        showCommunityOnly = !showCommunityOnly;
        updateScopeBar();
        if (currentTab === "history") loadWatchHistory();
        else if (currentTab === "watchlater") loadWatchLater();
        else if (currentTab === "liked") loadLikedVideos();
      });
    }
  }

  updateScopeBar();

  // Initial load: History
  loadWatchHistory();
}

function formatRuntime(totalSeconds) {
  if (!totalSeconds || isNaN(totalSeconds) || totalSeconds <= 0) return "0:00";
  const s = Math.floor(totalSeconds);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function getMostViewedTitle(videos) {
  if (!videos || videos.length === 0) return "—";
  let maxV = videos[0];
  for (const v of videos) {
    if ((Number(v.views) || 0) > (Number(maxV.views) || 0)) {
      maxV = v;
    }
  }
  return maxV.title || "Untitled tape";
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
