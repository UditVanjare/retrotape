// Video Grid & Tape Archive Catalog Component
// Renders brutalist tape shelf, tags filter row, and responsive 3-column desktop grid

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { formatDuration, formatViews, formatTimeAgo, getThumbnailUrl, getInitials } from "../utils/formatters.js";
import { showToast } from "../utils/toast.js";

export function renderVideoGrid(container, { title = "FEATURED STREAMS & VIDEOS", showFilters = true, initialQuery = "", initialTag = "all" } = {}) {
  let currentPage = 1;
  let currentSort = "createdAt";
  let currentSortType = "desc";
  let currentTag = initialTag || store.getState().activeTag || "all";
  let currentQuery = initialQuery || store.getState().searchQuery || "";
  let isLoading = false;
  let totalPages = 1;
  let totalVideosCount = 0;

  container.innerHTML = `
    <div class="archive-catalog-section">
      <!-- Archive Catalog Page Heading for SEO & Visual Hierarchy -->
      <header class="archive-header-banner">
        <div class="archive-header-telemetry">
          <span class="vault-orange-box"></span>
          <span class="archive-header-badge">// SOVEREIGN ARCHIVE CATALOG</span>
        </div>
        <h1 class="archive-catalog-headline">${escapeHtml(title)}</h1>
      </header>

      ${
        showFilters
          ? `
        <!-- Filter Tabs & Sort Row (Single-line horizontally scrollable tag bar) -->
        <div class="archive-filter-row">
          <div class="filter-chips-scroll-wrap">
            <button class="chips-scroll-btn chips-scroll-left" id="chips-scroll-prev" type="button" aria-label="Scroll tags left">‹</button>
            <div class="filter-chips-bar" id="popular-tags-bar">
              <button class="filter-chip-btn active" data-tag="all">All</button>
            </div>
            <button class="chips-scroll-btn chips-scroll-right" id="chips-scroll-next" type="button" aria-label="Scroll tags right">›</button>
          </div>

          <div class="sort-controls-wrap">
            <span class="sort-label">SORT</span>
            <div class="select-wrapper">
              <select class="tape-sort-select" id="video-sort-select">
                <option value="createdAt:desc">Newest first ▾</option>
                <option value="views:desc">Most viewed ▾</option>
                <option value="duration:desc">Longest duration ▾</option>
                <option value="title:asc">Title (A-Z) ▾</option>
              </select>
            </div>
          </div>
        </div>
      `
          : ""
      }

      ${
        currentQuery || currentTag !== "all"
          ? `
        <div class="active-filter-banner" style="margin-bottom: 24px; display: flex; align-items: center; justify-content: space-between; gap: 12px; border-bottom: var(--border-thin); padding-bottom: 12px;">
          <span style="font-family: var(--font-mono); font-size: 0.85rem; font-weight: 700; text-transform: uppercase;">
            ${currentQuery ? `SEARCH: &ldquo;${escapeHtml(currentQuery)}&rdquo;` : `FILTER: /${escapeHtml(currentTag)}`}
          </span>
          <button class="btn-clear-filters" id="clear-filter-btn">
            &larr; Reset to All Tapes
          </button>
        </div>
      `
          : ""
      }

      <!-- Videos Grid Container (3 IN A ROW ON DESKTOP) -->
      <div id="video-cards-grid" class="videos-grid desktop-three-columns">
        <!-- Dynamically rendered -->
      </div>

      <!-- Pagination Bar -->
      <div id="pagination-controls" class="pagination-bar">
        <!-- Dynamically rendered -->
      </div>
    </div>
  `;

  const gridEl = container.querySelector("#video-cards-grid");
  const paginationEl = container.querySelector("#pagination-controls");
  const tagsBar = container.querySelector("#popular-tags-bar");
  const scrollPrevBtn = container.querySelector("#chips-scroll-prev");
  const scrollNextBtn = container.querySelector("#chips-scroll-next");

  const updateTagScrollButtons = () => {
    if (!tagsBar || !scrollPrevBtn || !scrollNextBtn) return;
    const hasOverflow = tagsBar.scrollWidth > tagsBar.clientWidth + 4;
    scrollPrevBtn.style.display = hasOverflow && tagsBar.scrollLeft > 10 ? "flex" : "none";
    scrollNextBtn.style.display = hasOverflow && tagsBar.scrollLeft < tagsBar.scrollWidth - tagsBar.clientWidth - 10 ? "flex" : "none";
  };

  if (scrollPrevBtn && scrollNextBtn && tagsBar) {
    scrollPrevBtn.addEventListener("click", () => {
      tagsBar.scrollBy({ left: -220, behavior: "smooth" });
    });
    scrollNextBtn.addEventListener("click", () => {
      tagsBar.scrollBy({ left: 220, behavior: "smooth" });
    });
    tagsBar.addEventListener("scroll", updateTagScrollButtons, { passive: true });
    window.addEventListener("resize", updateTagScrollButtons, { passive: true });
  }

  // Load and sync popular tags from backend (strictly scoped to active community & configured limits)
  async function loadPopularTags() {
    if (!tagsBar) return;
    try {
      const activeCommId = store.getState().activeCommunityId;
      const res = await api.getPopularTags(activeCommId || "null");
      const tags = (Array.isArray(res) ? res : res?.tags || []).filter(
        (item) => item && typeof item.tag === "string" && item.tag.trim().length > 0
      );
      const hasAudio = !Array.isArray(res) && Boolean(res?.hasAudio);
      const hasPosts = !Array.isArray(res) && Boolean(res?.hasPosts);

      // Check if currentTag is valid and in active use in this context
      const isSongFilter = currentTag === "songs" && hasAudio;
      const isPostFilter = currentTag === "posts" && hasPosts;
      const isTagInUse = tags.some((t) => t.tag.toLowerCase() === currentTag.toLowerCase());

      if (currentTag !== "all" && !isSongFilter && !isPostFilter && !isTagInUse) {
        currentTag = "all";
        store.state.activeTag = "all";
      }

      let html = `<button class="filter-chip-btn ${currentTag === "all" ? "active" : ""}" data-tag="all">All</button>`;

      if (hasAudio) {
        html += `<button class="filter-chip-btn ${currentTag === "songs" ? "active" : ""}" data-tag="songs">/songs 🎵</button>`;
      }

      if (hasPosts) {
        html += `<button class="filter-chip-btn ${currentTag === "posts" ? "active" : ""}" data-tag="posts">/posts 🖼️</button>`;
      }

      // Render ONLY tags that are actively in use by published videos
      tags.forEach((item) => {
        if (item.tag.toLowerCase() === "songs" && hasAudio) return;
        if (item.tag.toLowerCase() === "posts" && hasPosts) return;
        const isActive = currentTag.toLowerCase() === item.tag.toLowerCase();
        html += `
          <button class="filter-chip-btn ${isActive ? "active" : ""}" data-tag="${escapeHtml(item.tag)}">
            /${escapeHtml(item.tag)}
          </button>
        `;
      });

      tagsBar.innerHTML = html;
      setTimeout(updateTagScrollButtons, 50);

      // Attach click handlers
      tagsBar.querySelectorAll(".filter-chip-btn").forEach((chip) => {
        chip.addEventListener("click", () => {
          tagsBar.querySelectorAll(".filter-chip-btn").forEach((c) => c.classList.remove("active"));
          chip.classList.add("active");
          currentTag = chip.getAttribute("data-tag");
          store.state.activeTag = currentTag;
          currentPage = 1;
          fetchVideos();
        });
      });
    } catch (e) {
      console.warn("Could not load popular tags:", e);
    }
  }

  // Load videos function
  async function fetchVideos() {
    if (isLoading) return;
    isLoading = true;
  // Module-level in-memory cache for video catalog
  const activeCommId = store.getState().activeCommunityId;
  const cacheKey = `${activeCommId || "null"}_${currentPage}_${currentTag}_${currentQuery}_${currentSort}_${currentSortType}`;
  const cached = window.__retrotapeVideoCache?.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < 120000) {
    // 0ms instant render from cache
    renderCards(cached.videos);
    renderPagination(cached.page, cached.totalPages);
  } else {
    gridEl.innerHTML = `
      <div class="tape-loading-state">
        <div class="tape-loading-spinner"></div>
        <div class="tape-loading-text">SEARCHING PHYSICAL ARCHIVES...</div>
      </div>
    `;
  }

  try {
    const isSongFilter = currentTag === "songs" || currentTag === "audio";
    const isPostFilter = currentTag === "posts" || currentTag === "post";
    const res = await api.getAllVideos({
      page: currentPage,
      limit: 12,
      query: currentQuery,
      tag: !isSongFilter && !isPostFilter && currentTag !== "all" ? currentTag : "",
      mediaType: isSongFilter ? "audio" : isPostFilter ? "post" : "",
      sortBy: currentSort,
      sortType: currentSortType,
      communityId: activeCommId || "null",
    });

    const rawVideos = res.videos || [];
    // Strict client-side isolation: ensure no tapes from other communities leak into active shelf
    const videos = activeCommId
      ? rawVideos.filter((v) => {
          const vCommId = (v.community?._id || v.community)?.toString() || null;
          return vCommId === activeCommId.toString();
        })
      : rawVideos.filter((v) => !((v.community?._id || v.community)));

    totalPages = res.totalPages || 1;
    totalVideosCount = res.total !== undefined ? res.total : videos.length;

    // Cache the fresh result
    if (!window.__retrotapeVideoCache) window.__retrotapeVideoCache = new Map();
    window.__retrotapeVideoCache.set(cacheKey, {
      videos,
      page: res.page || currentPage,
      totalPages,
      timestamp: Date.now(),
    });

    renderCards(videos);
    renderPagination(res.page || currentPage, totalPages);
  } catch (error) {
      console.warn("Failed to load videos:", error);
      gridEl.innerHTML = `
        <div class="tape-empty-box">
          <div class="empty-status-tag">ARCHIVE ERROR</div>
          <h3 class="empty-title">${store.getState().isBackendHealthy ? "NO TAPES FOUND" : "ARCHIVE DATABASE OFFLINE"}</h3>
          <p class="empty-desc">${error.message || "Ensure server is running or publish the first tape to the shelf."}</p>
          <div class="empty-actions">
            <button class="btn-tape-primary" id="grid-upload-btn">Upload Tape +</button>
            <button class="btn-tape-outline" id="grid-retry-btn">Retry Archive</button>
          </div>
        </div>
      `;

      gridEl.querySelector("#grid-retry-btn")?.addEventListener("click", fetchVideos);
      gridEl.querySelector("#grid-upload-btn")?.addEventListener("click", () => {
        if (!store.getState().isAuthenticated) {
          window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
        } else {
          window.dispatchEvent(new CustomEvent("modal:open-upload"));
        }
      });
    } finally {
      isLoading = false;
    }
  }

  function renderCards(videos) {
    if (!videos || videos.length === 0) {
      const activeComm = store.getState().activeCommunity;
      const emptyTitle = activeComm
        ? `NO TAPES IN ${escapeHtml(activeComm.name).toUpperCase()}`
        : currentTag !== "all"
        ? `NO TAPES TAGGED /${escapeHtml(currentTag).toUpperCase()}`
        : "NO TAPES ON SHELF";

      const emptyDesc = activeComm
        ? `This community has no video or audio tapes yet. Be the first creator to share a memory or upload a tape to ${escapeHtml(activeComm.name)}!`
        : currentTag !== "all"
        ? "Try selecting another tag or clearing your active filters."
        : "Be the first creator to upload a video or audio asset into the physical catalog.";

      gridEl.innerHTML = `
        <div class="tape-empty-box">
          <div class="empty-status-tag">${activeComm ? "COMMUNITY SHELF EMPTY" : "SHELF EMPTY"}</div>
          <h3 class="empty-title">${emptyTitle}</h3>
          <p class="empty-desc">${emptyDesc}</p>
          <div class="empty-actions">
            ${
              currentTag !== "all"
                ? `<button class="btn-tape-primary" id="empty-clear-tag-btn">Show All Tapes</button>`
                : `<button class="btn-tape-primary" id="empty-upload-btn">Upload ${activeComm ? `Tape to ${escapeHtml(activeComm.name)}` : "First Tape"} +</button>`
            }
            <button class="btn-tape-outline" id="empty-browse-comm-btn">Browse Other Communities</button>
          </div>
        </div>
      `;

      gridEl.querySelector("#empty-browse-comm-btn")?.addEventListener("click", () => {
        window.dispatchEvent(new CustomEvent("modal:open-discover-communities"));
      });

      gridEl.querySelector("#empty-clear-tag-btn")?.addEventListener("click", () => {
        currentTag = "all";
        tagsBar?.querySelectorAll(".filter-chip-btn").forEach((c) => {
          c.classList.toggle("active", c.getAttribute("data-tag") === "all");
        });
        fetchVideos();
      });

      gridEl.querySelector("#empty-upload-btn")?.addEventListener("click", () => {
        if (!store.getState().isAuthenticated) {
          window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
        } else {
          window.dispatchEvent(new CustomEvent("modal:open-upload"));
        }
      });
      return;
    }

    gridEl.innerHTML = videos
      .map((video, index) => {
        const owner = video.owner || {};
        const videoTags = Array.isArray(video.tags) ? video.tags : [];
        const tapeNum = String(index + 1).padStart(2, "0");
        const initials = getInitials(owner.fullName || owner.username || "Creator");
        const formattedDur = formatDuration(video.duration);
        
        // Strictly determine audio vs post vs video
        const fileExt = (video.videoFile || "").split("?")[0].toLowerCase();
        const isVideoFile = /\.(mp4|webm|mov|mkv|avi|m4v|3gp|flv|wmv)$/i.test(fileExt);
        const isAudioFile = /\.(mp3|wav|ogg|flac|m4a|aac|wma|opus|weba)$/i.test(fileExt);
        const isPost = video.mediaType === "post" || (!video.mediaType && /\.(jpe?g|png|gif|webp|svg)$/i.test(fileExt));
        const isSong = !isPost && !isVideoFile && (video.mediaType === "audio" || isAudioFile);

        return `
          <div class="tape-card ${isPost ? "tape-card-post" : isSong ? "tape-card-song" : ""}" data-video-id="${video._id}" role="article" tabindex="0">
            <!-- Tape Header Bar (TAPE 01, TRACK 01, or POST 01) -->
            <div class="tape-card-header">
              <span class="tape-card-serial">${isPost ? `📷 POST ${tapeNum}` : isSong ? `<span class="mini-disk-icon"></span> TRACK ${tapeNum}` : `TAPE ${tapeNum}`}</span>
              <div style="display: flex; align-items: center; gap: 6px;">
                ${
                  isPost
                    ? `<span class="tape-card-song-badge tape-card-post-badge">POST</span>`
                    : isSong
                    ? `<span class="tape-card-song-badge tape-card-audio-badge">AUDIO</span>`
                    : `<span class="tape-card-song-badge tape-card-video-badge">VIDEO</span>`
                }
                <span class="tape-card-time">${isPost ? "IMAGE" : formattedDur}</span>
              </div>
            </div>

            <!-- Tape Media / Thumbnail Area with Diagonal Stripes & Full Uncropped Photo Display -->
            <div class="tape-card-media">
              <div class="tape-stripes-bg"></div>
              ${
                video.thumbnail
                  ? `
                <div class="tape-thumb-backdrop" style="background-image: url('${getThumbnailUrl(video.thumbnail)}');"></div>
                <img src="${getThumbnailUrl(video.thumbnail)}" alt="${escapeHtml(video.title)} - ${isSong ? "Audio Track" : isPost ? "Image Post" : "Analog Video Tape"} on RetroTape" class="tape-thumb-image" loading="lazy" />
              `
                  : ""
              }
              <div class="tape-play-square ${isPost ? "tape-post-square" : ""}" title="${isPost ? "View Post" : isSong ? "Play Audio Track" : "Play Tape"}">
                ${
                  isPost
                    ? `
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2">
                    <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                    <circle cx="8.5" cy="8.5" r="1.5"></circle>
                    <polyline points="21 15 16 10 5 21"></polyline>
                  </svg>
                `
                    : isSong
                    ? `
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2.5">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polygon points="10 8 16 12 10 16 10 8" fill="#000000"></polygon>
                  </svg>
                `
                    : `
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#000000">
                    <polygon points="6 4 20 12 6 20 6 4"></polygon>
                  </svg>
                `
                }
              </div>
            </div>

            <!-- Tape Information Area -->
            <div class="tape-card-info">
              <h3 class="tape-card-title">${escapeHtml(video.title)}</h3>

              <!-- Creator Info & Metadata Row -->
              <div class="tape-creator-row">
                <div class="tape-creator-profile" data-channel-username="${owner.username || ""}" title="View @${owner.username || ""}'s profile">
                  <div class="tape-creator-avatar">
                    ${
                      owner.avatar
                        ? `<img src="${owner.avatar}" alt="${escapeHtml(owner.fullName || owner.username || "Creator")}'s avatar" class="tape-avatar-img" />`
                        : `<span>${initials}</span>`
                    }
                  </div>
                  <span class="tape-creator-name">${escapeHtml(owner.fullName || owner.username || "Creator")}</span>
                </div>

                <div class="tape-meta-stats">
                  <span>${formatViews(video.views)}</span>
                  <span class="meta-dot">&bull;</span>
                  <span>${formatTimeAgo(video.createdAt)}</span>
                </div>
              </div>

              <!-- Tags Row (/synthwave /music /gaming) -->
              <div class="tape-tags-row">
                ${
                  videoTags.length > 0
                    ? videoTags
                        .slice(0, 3)
                        .map((t) => `<button type="button" class="tape-tag-link" data-tag-click="${escapeHtml(t)}">/${escapeHtml(t)}</button>`)
                        .join("")
                    : `<span class="tape-tag-link" style="color: #888;">/archive</span>`
                }
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    // Attach card click handlers
    gridEl.querySelectorAll(".tape-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        // Tag chip click within card
        const tagTrigger = e.target.closest("[data-tag-click]");
        if (tagTrigger) {
          e.stopPropagation();
          const tag = tagTrigger.getAttribute("data-tag-click");
          if (tag) {
            currentTag = tag;
            tagsBar?.querySelectorAll(".filter-chip-btn").forEach((c) => {
              c.classList.toggle("active", c.getAttribute("data-tag") === tag);
            });
            currentPage = 1;
            fetchVideos();
            return;
          }
        }

        // Channel click
        const channelTrigger = e.target.closest("[data-channel-username]");
        if (channelTrigger) {
          e.stopPropagation();
          const username = channelTrigger.getAttribute("data-channel-username");
          if (username) {
            store.setView("channel", { username });
            return;
          }
        }

        const videoId = card.getAttribute("data-video-id");
        if (videoId) {
          store.setView("watch", { videoId });
        }
      });

      // Keyboard accessibility (Enter to play tape)
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          const videoId = card.getAttribute("data-video-id");
          if (videoId) store.setView("watch", { videoId });
        }
      });
    });
  }

  function renderPagination(page, total) {
    if (total <= 1) {
      paginationEl.innerHTML = "";
      return;
    }

    paginationEl.innerHTML = `
      <button class="btn-tape-outline btn-sm" id="prev-page-btn" ${page <= 1 ? "disabled style='opacity: 0.35; cursor: not-allowed;'" : ""}>
        &larr; PREVIOUS
      </button>
      <span class="pagination-info">
        PAGE <strong>${page}</strong> / ${total}
      </span>
      <button class="btn-tape-outline btn-sm" id="next-page-btn" ${page >= total ? "disabled style='opacity: 0.35; cursor: not-allowed;'" : ""}>
        NEXT &rarr;
      </button>
    `;

    paginationEl.querySelector("#prev-page-btn")?.addEventListener("click", () => {
      if (currentPage > 1) {
        currentPage--;
        fetchVideos();
      }
    });

    paginationEl.querySelector("#next-page-btn")?.addEventListener("click", () => {
      if (currentPage < totalPages) {
        currentPage++;
        fetchVideos();
      }
    });
  }

  // Sort dropdown
  const sortSelect = container.querySelector("#video-sort-select");
  sortSelect?.addEventListener("change", (e) => {
    const [sortBy, sortType] = e.target.value.split(":");
    currentSort = sortBy;
    currentSortType = sortType;
    currentPage = 1;
    fetchVideos();
  });

  // Reset filters
  const resetBtn = container.querySelector("#clear-filter-btn");
  resetBtn?.addEventListener("click", () => {
    currentQuery = "";
    currentTag = "all";
    store.state.activeTag = "all";
    store.state.searchQuery = "";
    tagsBar?.querySelectorAll(".filter-chip-btn").forEach((c) => {
      c.classList.toggle("active", c.getAttribute("data-tag") === "all");
    });
    currentPage = 1;
    fetchVideos();
  });

  // Listen for newly uploaded tags and community switches
  const onTagsUpdated = () => {
    loadPopularTags();
    fetchVideos();
  };
  const onCommunityChanged = () => {
    currentPage = 1;
    currentTag = "all";
    store.state.activeTag = "all";
    loadPopularTags();
    fetchVideos();
  };

  if (container._tagsUpdateHandler) {
    window.removeEventListener("tags:updated", container._tagsUpdateHandler);
  }
  if (container._commChangeHandler) {
    window.removeEventListener("community:changed", container._commChangeHandler);
  }
  container._tagsUpdateHandler = onTagsUpdated;
  container._commChangeHandler = onCommunityChanged;
  window.addEventListener("tags:updated", onTagsUpdated);
  window.addEventListener("community:changed", onCommunityChanged);

  // Initial loads
  loadPopularTags();
  fetchVideos();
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
