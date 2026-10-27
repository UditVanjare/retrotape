// Playlists View Component (Tape Archive Brutalist Redesign)
// Fully matched with the photo specification: Cassette Shelf & Tracklist Slide

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { formatDuration, formatViews, getThumbnailUrl, getPlaylistCoverUrl } from "../utils/formatters.js";
import { showToast } from "../utils/toast.js";

export async function renderPlaylistsView(container) {
  const state = store.getState();
  const isAuth = state.isAuthenticated;
  const currentUser = state.currentUser;

  if (!isAuth || !currentUser?._id) {
    container.innerHTML = `
      <div class="shelf-container" style="padding-top: 48px; padding-bottom: 60px;">
        <div class="shelf-header">
          <div>
            <div class="shelf-tag-row">
              <span class="shelf-tag-square"></span>
              <span class="shelf-tag-text">YOUR SHELF</span>
            </div>
            <h1 class="shelf-headline">PLAYLISTS</h1>
            <div class="shelf-subtitle">Tape archive &amp; media collections</div>
          </div>
        </div>
        <div class="shelf-filter-bar">
          <button class="shelf-filter-pill active">All</button>
        </div>
        <div class="tracklist-card" style="padding: 48px 24px; text-align: center; max-width: 600px; margin: 40px auto;">
          <div class="empty-tape-artwork" style="margin: 0 auto 20px;">
            <img src="/retro-empty-tape.svg" alt="Tape Shelf Vault" />
          </div>
          <div class="empty-tape-badge">AUTHENTICATION REQUIRED</div>
          <h3 style="font-family: var(--font-sans); font-size: 1.6rem; font-weight: 900; margin-bottom: 8px;">
            Sign in to unlock your Tape Shelf
          </h3>
          <p style="font-family: var(--font-mono); font-size: 0.88rem; color: #555555; margin-bottom: 24px;">
            Access your curated mixtapes, record new tape collections, and sync your default Watch Later queue.
          </p>
          <button class="btn btn-primary" id="shelf-auth-btn" style="margin: 0 auto; padding: 12px 32px; font-weight: 800;">
            Sign In to Archive &rarr;
          </button>
        </div>
      </div>
    `;
    container.querySelector("#shelf-auth-btn")?.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
    });
    return;
  }

  // Initial skeleton shell
  container.innerHTML = `
    <div class="shelf-container" style="padding-top: 32px; padding-bottom: 60px;">
      <div class="shelf-header">
        <div>
          <div class="shelf-tag-row">
            <span class="shelf-tag-square"></span>
            <span class="shelf-tag-text">YOUR SHELF</span>
          </div>
          <h1 class="shelf-headline">PLAYLISTS</h1>
          <div class="shelf-subtitle" id="shelf-stats-subtitle">
            Loading tape vault...
          </div>
        </div>
        <button class="btn-new-playlist" id="new-playlist-top-btn">
          New playlist +
        </button>
      </div>

      <!-- Filter / Subnav Bar -->
      <div class="shelf-filter-bar" id="shelf-filter-bar">
        <button class="shelf-filter-pill active" data-filter="all">All</button>
        <button class="shelf-filter-link" data-filter="made-by-me">/made-by-me</button>
        <button class="shelf-filter-link" data-filter="watch-later">/watch-later</button>
        <button class="shelf-filter-link" data-filter="saved">/saved</button>
      </div>

      <!-- Two-Column Shelf Layout -->
      <div id="shelf-main-content">
        <div style="text-align: center; padding: 60px 0;">
          <div class="pulse-dot" style="margin: 0 auto 14px;"></div>
          <p style="font-family: var(--font-mono); font-size: 0.88rem; color: #555;">Reading magnetic tapes...</p>
        </div>
      </div>
    </div>
  `;

  let userPlaylists = [];
  let activePlaylistId = null;
  let currentFilter = "all";

  // Bind top "New playlist +" button
  container.querySelector("#new-playlist-top-btn")?.addEventListener("click", () => {
    openCreatePlaylistModal((newPlId) => {
      loadPlaylists(newPlId);
    });
  });

  // Bind filter tabs
  const filterBar = container.querySelector("#shelf-filter-bar");
  filterBar?.querySelectorAll("[data-filter]").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      const filter = tabBtn.getAttribute("data-filter");
      currentFilter = filter;
      updateFilterTabsUI();

      if (filter === "watch-later") {
        // Jump directly to Watch Later
        const wl = userPlaylists.find((p) => p.name.toLowerCase() === "watch later");
        if (wl) activePlaylistId = wl._id;
      }
      renderShelfLayout();
    });
  });

  function updateFilterTabsUI() {
    filterBar?.querySelectorAll("[data-filter]").forEach((btn) => {
      const filter = btn.getAttribute("data-filter");
      const isActive = filter === currentFilter;
      if (filter === "all") {
        btn.className = `shelf-filter-pill ${isActive ? "active" : ""}`;
      } else {
        btn.className = `shelf-filter-link ${isActive ? "active" : ""}`;
      }
    });
  }

  async function loadPlaylists(preferredSelectId = null) {
    try {
      const data = await api.getUserPlaylists(currentUser._id);
      userPlaylists = Array.isArray(data) ? data : [];

      // Ensure "Watch Later" is prioritized or always available
      let watchLaterPl = userPlaylists.find((p) => p.name.toLowerCase() === "watch later");
      if (!watchLaterPl) {
        // In the rare event it wasn't returned, re-fetch once
        userPlaylists.unshift({
          _id: "default-watch-later",
          name: "Watch Later",
          description: "Default tape queue to watch later",
          videos: [],
          owner: currentUser._id,
        });
      }

      if (preferredSelectId) {
        activePlaylistId = preferredSelectId;
      } else if (!activePlaylistId || !userPlaylists.some((p) => p._id === activePlaylistId)) {
        // Default to first playlist (or Watch Later if preferred)
        activePlaylistId = userPlaylists[0]?._id;
      }

      updateSummaryStats();
      renderShelfLayout();
    } catch (err) {
      console.error("Error loading playlists:", err);
      container.querySelector("#shelf-main-content").innerHTML = `
        <div class="tracklist-card" style="padding: 30px; text-align: center;">
          <h4 style="font-family: var(--font-sans); color: var(--tape-orange);">Failed to load tape shelf</h4>
          <p style="font-family: var(--font-mono); font-size: 0.85rem; color: #555; margin: 8px 0 16px;">${escapeHtml(err.message || "Network error")}</p>
          <button class="btn btn-secondary btn-sm" id="shelf-retry-btn">Retry</button>
        </div>
      `;
      container.querySelector("#shelf-retry-btn")?.addEventListener("click", () => loadPlaylists());
    }
  }

  function updateSummaryStats() {
    const subtitle = container.querySelector("#shelf-stats-subtitle");
    if (!subtitle) return;

    const count = userPlaylists.length;
    let totalClips = 0;
    let totalSeconds = 0;

    userPlaylists.forEach((pl) => {
      const vids = pl.videos || [];
      totalClips += vids.length;
      vids.forEach((v) => {
        totalSeconds += Number(v.duration) || 0;
      });
    });

    const runtimeFormatted = formatDuration(totalSeconds);
    const mixtapeWord = count === 1 ? "1 mixtape" : `${count} mixtapes`;
    const clipsWord = totalClips === 1 ? "1 clip" : `${totalClips} clips`;

    subtitle.textContent = `${mixtapeWord} · ${clipsWord} · ${runtimeFormatted} total`;
  }

  function renderShelfLayout() {
    const mainContent = container.querySelector("#shelf-main-content");
    if (!mainContent) return;

    if (userPlaylists.length === 0) {
      mainContent.innerHTML = `
        <div class="tracklist-card" style="padding: 48px 24px; text-align: center; max-width: 580px; margin: 40px auto;">
          <div class="empty-tape-artwork" style="margin: 0 auto 16px;">
            <img src="/retro-empty-tape.svg" alt="Empty Vault" />
          </div>
          <div class="empty-tape-badge">VAULT EMPTY</div>
          <h3 style="font-family: var(--font-sans); font-size: 1.5rem; font-weight: 900; margin-bottom: 6px;">
            No Mixtapes on Shelf Yet
          </h3>
          <p style="font-family: var(--font-mono); font-size: 0.85rem; color: #555; margin-bottom: 20px;">
            Record your first tape collection or group videos for seamless playback.
          </p>
          <button class="btn btn-primary" id="shelf-empty-create-btn">
            + Record a new mixtape
          </button>
        </div>
      `;
      mainContent.querySelector("#shelf-empty-create-btn")?.addEventListener("click", () => {
        openCreatePlaylistModal((id) => loadPlaylists(id));
      });
      return;
    }

    // Filter playlists
    let displayedPlaylists = [...userPlaylists];
    if (currentFilter === "made-by-me") {
      displayedPlaylists = userPlaylists.filter((p) => p.name.toLowerCase() !== "watch later");
      if (displayedPlaylists.length === 0) displayedPlaylists = userPlaylists;
    } else if (currentFilter === "watch-later") {
      displayedPlaylists = userPlaylists.filter((p) => p.name.toLowerCase() === "watch later");
    } else if (currentFilter === "saved") {
      displayedPlaylists = userPlaylists;
    }

    // Active playlist
    let activePlaylist = displayedPlaylists.find((p) => p._id === activePlaylistId) || displayedPlaylists[0] || userPlaylists[0];
    if (!activePlaylist) return;
    activePlaylistId = activePlaylist._id;

    const videos = activePlaylist.videos || [];
    let activeRuntime = 0;
    videos.forEach((v) => {
      activeRuntime += Number(v.duration) || 0;
    });

    const isWatchLater = activePlaylist.name.toLowerCase() === "watch later";
    const visibilityLabel = isWatchLater ? "Queue" : "Public";

    const firstVideo = videos[0];
    const playlistAvatar = getPlaylistCoverUrl(videos, activePlaylist.name);

    mainContent.innerHTML = `
      <div class="shelf-layout">
        <!-- LEFT COLUMN: CASSETTE MIXTAPE CARD & SHELF -->
        <div class="shelf-left-col">
          <div class="mixtape-card" id="active-mixtape-card">
            <div class="cassette-case">
              <div class="cassette-inner-frame">
                <div class="cassette-sticker">
                  <div class="cassette-sticker-content">
                    <div class="cassette-side-tag">SIDE A</div>
                    <div class="cassette-title" id="cassette-sticker-title">${escapeHtml(activePlaylist.name)}</div>
                  </div>
                  <div class="cassette-cover-badge" title="${videos.length > 0 ? "First video avatar" : "Blank tape avatar"}">
                    <img src="${playlistAvatar}" alt="${escapeHtml(activePlaylist.name)}" class="cassette-cover-thumb" />
                  </div>
                </div>
                <div class="cassette-reels-window">
                  <div class="cassette-spool" id="spool-left"><div class="cassette-spool-hole"></div></div>
                  <div class="cassette-spool" id="spool-right"><div class="cassette-spool-hole"></div></div>
                </div>
              </div>
            </div>
            <div class="mixtape-info">
              <div style="display: flex; gap: 12px; align-items: center; margin-bottom: 8px;">
                <img src="${playlistAvatar}" alt="${escapeHtml(activePlaylist.name)}" style="width: 48px; height: 32px; object-fit: cover; border: 1.5px solid #000; box-shadow: 2px 2px 0px #000; flex-shrink: 0;" />
                <div style="flex: 1; min-width: 0;">
                  <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
                    <div class="mixtape-name" id="mixtape-info-name" style="margin-bottom: 0;">${escapeHtml(activePlaylist.name)}</div>
                    ${
                      !isWatchLater
                        ? `
                      <button class="comment-action-btn delete-active-pl-btn" data-pl-id="${activePlaylist._id}" title="Delete mixtape" style="color: #666; font-size: 0.76rem; font-family: var(--font-mono); padding: 2px 6px;">
                        ✕ Delete
                      </button>
                    `
                        : `<span class="tape-shelf-badge" style="background: var(--tape-orange); color: #000; font-size: 0.65rem;">DEFAULT</span>`
                    }
                  </div>
                </div>
              </div>
              <div class="mixtape-meta-row">
                <span class="mixtape-stats" id="mixtape-info-stats">
                  ${videos.length} ${videos.length === 1 ? "clip" : "clips"} · ${formatDuration(activeRuntime)}
                </span>
                <span class="mixtape-visibility-badge">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="#FF3E00" stroke="#000" stroke-width="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="2" fill="#FF3E00"/>
                    <polyline points="7 12 10 15 16 8" stroke="#FFFFFF" stroke-width="2.5" fill="none"/>
                  </svg>
                  ${visibilityLabel}
                </span>
              </div>
            </div>
          </div>

          <!-- Dashed Record New Mixtape Button -->
          <button class="btn-record-mixtape" id="record-mixtape-btn">
            + Record a new mixtape
          </button>

          <!-- Cassette Shelf Selector (when multiple playlists exist) -->
          ${
            userPlaylists.length > 1
              ? `
            <div style="margin-top: 18px;">
              <div style="font-family: var(--font-mono); font-size: 0.72rem; font-weight: 800; color: #555; letter-spacing: 0.08em; margin-bottom: 8px; text-transform: uppercase;">
                SELECT CASSETTE (${userPlaylists.length})
              </div>
              <div class="mixtapes-shelf-list">
                ${userPlaylists
                  .map((pl) => {
                    const isSelected = pl._id === activePlaylistId;
                    const isWL = pl.name.toLowerCase() === "watch later";
                    const plAvatar = getPlaylistCoverUrl(pl.videos, pl.name);
                    return `
                    <div class="tape-shelf-item ${isSelected ? "is-active" : ""}" data-switch-pl-id="${pl._id}">
                      <div class="tape-shelf-left">
                        <img src="${plAvatar}" alt="${escapeHtml(pl.name)}" class="tape-shelf-avatar" />
                        <span class="tape-shelf-title">${escapeHtml(pl.name)}</span>
                        ${isWL ? `<span class="tape-shelf-badge">QUEUE</span>` : ""}
                      </div>
                      <span class="tape-shelf-count">${pl.videos?.length || 0} clips</span>
                    </div>
                  `;
                  })
                  .join("")}
              </div>
            </div>
          `
              : ""
          }
        </div>

        <!-- RIGHT COLUMN: TRACKLIST INSPECTOR SLIDE -->
        <div class="shelf-right-col">
          <div class="tracklist-card">
            <div class="tracklist-header">
              <div style="display: flex; align-items: center; gap: 14px;">
                <img src="${playlistAvatar}" alt="${escapeHtml(activePlaylist.name)}" class="tracklist-avatar-img" />
                <div>
                  <div class="tracklist-side-label">SIDE A — TRACKLIST</div>
                  <div class="tracklist-title" id="tracklist-header-title">${escapeHtml(activePlaylist.name)}</div>
                </div>
              </div>
              <button class="btn-play-all" id="tracklist-play-all-btn" ${videos.length === 0 ? 'style="opacity: 0.6;"' : ""}>
                Play all
              </button>
            </div>

            <!-- Track Rows or Retro Zero-Video Empty State -->
            <div class="tracklist-body" id="tracklist-body-rows">
              ${
                videos.length === 0
                  ? `
                <div class="tracklist-empty-tape">
                  <div class="empty-tape-artwork">
                    <img src="${getPlaylistCoverUrl([], activePlaylist.name)}" alt="${escapeHtml(activePlaylist.name)}" />
                  </div>
                  <div class="empty-tape-badge">SIDE A // BLANK CASSETTE</div>
                  <h4 class="empty-tape-title">No clips on this side yet</h4>
                  <p class="empty-tape-desc">
                    This tape is clean and ready for recording. Add video clips to begin your custom mixtape queue.
                  </p>
                  <button class="empty-tape-btn" id="empty-state-add-btn">
                    + Add first video to tape
                  </button>
                </div>
              `
                  : videos
                      .map((video, idx) => {
                        const indexStr = (idx + 1).toString().padStart(2, "0");
                        const thumb = video.thumbnail ? getThumbnailUrl(video.thumbnail) : "";
                        const uploader = video.owner?.fullName || video.owner?.username || "creator";
                        return `
                    <div class="track-row" data-video-id="${video._id}">
                      <div class="track-index">${indexStr}</div>
                      <div class="track-thumb play-track-trigger" data-video-id="${video._id}" title="Play ${escapeHtml(video.title)}">
                        <div class="track-stripes"></div>
                        ${thumb ? `<img src="${thumb}" alt="${escapeHtml(video.title)}" class="track-img" />` : ""}
                      </div>
                      <div class="track-info">
                        <div class="track-title play-track-trigger" data-video-id="${video._id}">${escapeHtml(video.title)}</div>
                        <div class="track-uploader">${escapeHtml(uploader)}</div>
                      </div>
                      <div class="track-duration">${formatDuration(video.duration)}</div>
                      <div class="track-actions">
                        <button class="btn-track-action play-track-trigger" data-video-id="${video._id}" title="Play Track">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="#000000"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
                        </button>
                        <button class="btn-track-action btn-track-delete remove-track-btn" data-video-id="${video._id}" title="Remove track from this mixtape">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                      </div>
                    </div>
                  `;
                      })
                      .join("")
              }
            </div>

            <!-- Dashed Add a Video to this Side Box -->
            <div class="track-add-box" id="track-add-video-btn">
              + Add a video to this side
            </div>

            <!-- Bottom Status Footer Bar -->
            <div class="tracklist-footer">
              <span id="tracklist-footer-clips">${videos.length} ${videos.length === 1 ? "CLIP" : "CLIPS"}</span>
              <span id="tracklist-footer-runtime">RUNTIME ${formatDuration(activeRuntime)}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    // Event Bindings
    // 1. Record new mixtape dashed box
    mainContent.querySelector("#record-mixtape-btn")?.addEventListener("click", () => {
      openCreatePlaylistModal((id) => loadPlaylists(id));
    });

    // 2. Shelf items switcher
    mainContent.querySelectorAll("[data-switch-pl-id]").forEach((item) => {
      item.addEventListener("click", () => {
        const targetId = item.getAttribute("data-switch-pl-id");
        activePlaylistId = targetId;
        renderShelfLayout();
      });
    });

    // 3. Delete active playlist button
    mainContent.querySelector(".delete-active-pl-btn")?.addEventListener("click", async (e) => {
      const plId = e.currentTarget.getAttribute("data-pl-id");
      if (confirm(`Are you sure you want to delete mixtape "${activePlaylist.name}"?`)) {
        try {
          await api.deletePlaylist(plId);
          showToast("Mixtape deleted from vault", "success");
          activePlaylistId = null;
          loadPlaylists();
        } catch (err) {
          showToast(err.message || "Failed to delete playlist", "error");
        }
      }
    });

    // 4. Play all button
    mainContent.querySelector("#tracklist-play-all-btn")?.addEventListener("click", () => {
      if (videos.length === 0) {
        showToast("Add videos to this tape before playing!", "info");
        return;
      }
      // Start tape reel spin animation
      mainContent.querySelectorAll(".cassette-spool").forEach((spool) => spool.classList.add("spinning"));
      const firstVideoId = videos[0]._id;
      setTimeout(() => {
        store.setView("watch", { videoId: firstVideoId });
      }, 350);
    });

    // 5. Individual play triggers
    mainContent.querySelectorAll(".play-track-trigger").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const vId = el.getAttribute("data-video-id");
        if (vId) {
          mainContent.querySelectorAll(".cassette-spool").forEach((spool) => spool.classList.add("spinning"));
          setTimeout(() => {
            store.setView("watch", { videoId: vId });
          }, 200);
        }
      });
    });

    // 6. Remove track from playlist button
    mainContent.querySelectorAll(".remove-track-btn").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const vId = btn.getAttribute("data-video-id");
        try {
          await api.removeVideoFromPlaylist(vId, activePlaylist._id);
          showToast("Clip removed from mixtape", "info");
          // Update local state without full reload
          activePlaylist.videos = activePlaylist.videos.filter((v) => (v._id || v) !== vId);
          updateSummaryStats();
          renderShelfLayout();
        } catch (err) {
          showToast(err.message || "Failed to remove video", "error");
        }
      });
    });

    // 7. Add video to this side triggers
    const openAddDialog = () => {
      openVideoPickerModal(activePlaylist, () => {
        loadPlaylists(activePlaylist._id);
      });
    };
    mainContent.querySelector("#track-add-video-btn")?.addEventListener("click", openAddDialog);
    mainContent.querySelector("#empty-state-add-btn")?.addEventListener("click", openAddDialog);
  }

  // Initial load
  loadPlaylists();
}

// Modal: Create New Playlist / Mixtape
function openCreatePlaylistModal(onCreated) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay open";

  overlay.innerHTML = `
    <div class="modal-dialog" style="max-width: 520px; border: var(--border-thick); box-shadow: 8px 8px 0px #000000;">
      <div class="modal-header" style="background-color: var(--tape-orange); border-bottom: var(--border-thick); padding: 16px 20px;">
        <div>
          <div style="font-family: var(--font-mono); font-size: 0.72rem; font-weight: 800; letter-spacing: 0.1em; color: #000;">
            REC // NEW TAPE VAULT
          </div>
          <h3 class="modal-title" style="font-family: var(--font-sans); font-size: 1.4rem; font-weight: 900; color: #000; margin: 0;">
            Record a New Mixtape
          </h3>
        </div>
        <button class="modal-close-btn" style="color: #000; font-size: 1.6rem; font-weight: 900;">&times;</button>
      </div>

      <div class="modal-body" style="padding: 24px; background: #FFFFFF;">
        <!-- Retro Tape Avatar Preview -->
        <div style="text-align: center; margin-bottom: 20px;">
          <div class="empty-tape-artwork" style="max-width: 180px; margin: 0 auto 8px;">
            <img id="modal-tape-preview-img" src="/retro-empty-tape.svg" alt="Tape Preview" />
          </div>
          <div style="font-family: var(--font-mono); font-size: 0.72rem; color: #555;">
            BLANK TAPE • C-60 AUDIO/VIDEO CASSETTE
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 16px;">
          <label class="form-label" style="font-family: var(--font-mono); font-size: 0.8rem; font-weight: 800; text-transform: uppercase;">
            Tape Title *
          </label>
          <input 
            type="text" 
            id="new-mixtape-name-input" 
            class="form-input" 
            placeholder="e.g. Midnight Synthwave &amp; Lo-Fi" 
            style="border: var(--border-thick); font-weight: 700; box-shadow: 2px 2px 0px #000;" 
            required 
            autofocus
          />
        </div>

        <div class="form-group" style="margin-bottom: 24px;">
          <label class="form-label" style="font-family: var(--font-mono); font-size: 0.8rem; font-weight: 800; text-transform: uppercase;">
            Liner Notes / Description (Optional)
          </label>
          <textarea 
            id="new-mixtape-desc-input" 
            class="form-textarea" 
            rows="3" 
            placeholder="Notes about this tape collection..."
            style="border: var(--border-thick); font-family: var(--font-mono); font-size: 0.85rem;"
          ></textarea>
        </div>

        <button class="btn btn-primary" id="submit-create-mixtape-btn" style="width: 100%; padding: 12px; font-weight: 900; font-size: 1rem; border: var(--border-thick); box-shadow: 4px 4px 0px #000;">
          Record Mixtape &rarr;
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const closeDialog = () => overlay.remove();
  overlay.querySelector(".modal-close-btn")?.addEventListener("click", closeDialog);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeDialog();
  });

  const nameInput = overlay.querySelector("#new-mixtape-name-input");
  nameInput?.addEventListener("input", (e) => {
    const val = e.target.value.trim();
    const previewImg = overlay.querySelector("#modal-tape-preview-img");
    if (previewImg) {
      previewImg.src = getPlaylistCoverUrl([], val || "UNTITLED MIXTAPE");
    }
  });

  overlay.querySelector("#submit-create-mixtape-btn")?.addEventListener("click", async () => {
    const name = nameInput.value.trim();
    const description = overlay.querySelector("#new-mixtape-desc-input").value.trim();
    if (!name) {
      showToast("Please enter a title for your mixtape", "error");
      nameInput.focus();
      return;
    }
    try {
      const res = await api.createPlaylist(name, description);
      showToast(`Mixtape "${name}" created!`, "success");
      closeDialog();
      if (onCreated) onCreated(res?._id);
    } catch (e) {
      showToast(e.message || "Failed to create playlist", "error");
    }
  });
}

// Modal: Video Picker to add video to active playlist ("+ Add a video to this side")
async function openVideoPickerModal(playlist, onAdded) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay open";

  overlay.innerHTML = `
    <div class="modal-dialog" style="max-width: 640px; border: var(--border-thick); box-shadow: 8px 8px 0px #000000;">
      <div class="modal-header" style="background-color: #000000; color: #FFFFFF; border-bottom: var(--border-thick); padding: 16px 20px;">
        <div>
          <div style="font-family: var(--font-mono); font-size: 0.72rem; font-weight: 800; letter-spacing: 0.1em; color: var(--tape-orange);">
            TAPE SELECTOR // ${escapeHtml(playlist.name).toUpperCase()}
          </div>
          <h3 class="modal-title" style="font-family: var(--font-sans); font-size: 1.3rem; font-weight: 900; color: #FFFFFF; margin: 0;">
            Add Video to Tape
          </h3>
        </div>
        <button class="modal-close-btn" style="color: #FFFFFF; font-size: 1.6rem; font-weight: 900;">&times;</button>
      </div>

      <div class="modal-body" style="padding: 20px; background: var(--bg-canvas);">
        <input 
          type="text" 
          id="picker-search-input" 
          class="form-input" 
          placeholder="Filter videos by title..." 
          style="margin-bottom: 16px; border: var(--border-thick); background: #FFFFFF; box-shadow: 2px 2px 0px #000;" 
        />

        <div id="picker-videos-list" style="max-height: 380px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px;">
          <div style="text-align: center; padding: 40px 0;">
            <div class="pulse-dot" style="margin: 0 auto 12px;"></div>
            <p style="font-family: var(--font-mono); font-size: 0.82rem; color: #555;">Loading archive videos...</p>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const closeDialog = () => overlay.remove();
  overlay.querySelector(".modal-close-btn")?.addEventListener("click", closeDialog);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeDialog();
  });

  const videosListEl = overlay.querySelector("#picker-videos-list");
  const searchInput = overlay.querySelector("#picker-search-input");

  try {
    const res = await api.getVideos(1, 40);
    const allVideos = res.docs || res.videos || [];
    const existingVideoIds = new Set((playlist.videos || []).map((v) => (v._id || v).toString()));

    function renderList(query = "") {
      const q = query.toLowerCase().trim();
      const filtered = allVideos.filter((v) => {
        if (!q) return true;
        return (v.title || "").toLowerCase().includes(q) || (v.description || "").toLowerCase().includes(q);
      });

      if (filtered.length === 0) {
        videosListEl.innerHTML = `
          <div style="text-align: center; padding: 30px; font-family: var(--font-mono); font-size: 0.85rem; color: #555;">
            No videos found matching "${escapeHtml(query)}"
          </div>
        `;
        return;
      }

      videosListEl.innerHTML = filtered
        .map((video) => {
          const isAlreadyIn = existingVideoIds.has(video._id.toString());
          const thumb = getThumbnailUrl(video.thumbnail);
          const uploader = video.owner?.fullName || video.owner?.username || "creator";
          return `
          <div class="video-picker-item">
            <img src="${thumb}" alt="thumb" style="width: 84px; aspect-ratio: 16/9; object-fit: cover; border: 1.5px solid #000; background: #000; flex-shrink: 0;" />
            <div style="flex: 1; min-width: 0;">
              <div style="font-family: var(--font-sans); font-weight: 800; font-size: 0.95rem; color: #000; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                ${escapeHtml(video.title)}
              </div>
              <div style="font-family: var(--font-mono); font-size: 0.76rem; color: #555;">
                ${escapeHtml(uploader)} • ${formatDuration(video.duration)} • ${formatViews(video.views)}
              </div>
            </div>
            <button 
              class="btn btn-sm ${isAlreadyIn ? "btn-secondary" : "btn-primary"} picker-add-btn" 
              data-v-id="${video._id}"
              ${isAlreadyIn ? "disabled style='opacity: 0.6; cursor: default;'" : ""}
            >
              ${isAlreadyIn ? "In Tape ✓" : "+ Add"}
            </button>
          </div>
        `;
        })
        .join("");

      videosListEl.querySelectorAll(".picker-add-btn:not([disabled])").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const videoId = btn.getAttribute("data-v-id");
          try {
            btn.textContent = "Adding...";
            btn.disabled = true;
            await api.addVideoToPlaylist(videoId, playlist._id);
            btn.textContent = "In Tape ✓";
            btn.className = "btn btn-sm btn-secondary picker-add-btn";
            existingVideoIds.add(videoId.toString());
            showToast("Video added to tape!", "success");
            if (onAdded) onAdded();
          } catch (err) {
            btn.textContent = "+ Add";
            btn.disabled = false;
            showToast(err.message || "Failed to add video", "error");
          }
        });
      });
    }

    renderList();

    searchInput?.addEventListener("input", (e) => {
      renderList(e.target.value);
    });
  } catch (err) {
    videosListEl.innerHTML = `<div style="text-align: center; color: red; padding: 20px;">Could not load videos</div>`;
  }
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
