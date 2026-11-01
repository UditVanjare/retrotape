import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { formatDuration, formatViews, formatTimeAgo, getAvatarUrl, getThumbnailUrl, getPlaylistCoverUrl, getInitials } from "../utils/formatters.js";
import { showToast } from "../utils/toast.js";
import { renderRetroTurntable } from "./RetroTurntable.js";
import { renderPlayerLoader } from "./PlayerLoader.js";
import { updateVideoSeo } from "../utils/seo.js";

let watchRenderCounter = 0;

export async function renderWatchView(container, videoId) {
  if (!videoId) {
    store.setView("home");
    return;
  }

  container.innerHTML = `
    <div class="container" style="padding-top: 24px;">
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px;">
        <button class="btn btn-ghost btn-sm" id="watch-back-btn">
          &larr; Back to Catalog
        </button>
      </div>

      <div class="watch-layout">
        <!-- Main Video & Metadata Column -->
        <div>
          <!-- Video Player Frame -->
          <div class="player-wrapper" id="player-wrapper">
            <!-- Player Loader renders immediately here -->
          </div>

          <!-- Video Loading State or Header -->
          <div id="video-details-container">
            <div style="padding: 24px 0; text-align: center;">
              <div class="pulse-dot" style="margin: 0 auto 12px;"></div>
              <p style="color: var(--text-muted); font-family: var(--font-mono);">Loading video stream &amp; metadata...</p>
            </div>
          </div>

          <!-- Comments Section -->
          <div id="video-comments-container">
            <!-- Rendered dynamically -->
          </div>
        </div>

        <!-- Sidebar: Up Next / Recommended Videos -->
        <div>
          <div class="comments-component-tag" style="margin-bottom: 6px;">
            <span class="vault-orange-box"></span>
            <span>NEXT IN QUEUE</span>
          </div>
          <h3 style="font-size: 1.25rem; font-weight: 900; margin-bottom: 18px; color: #000000; font-family: var(--font-sans); text-transform: uppercase; letter-spacing: -0.02em;">
            Up Next &amp; Recommended
          </h3>
          <div id="up-next-videos-list" style="display: flex; flex-direction: column; gap: 14px;">
            <!-- Rendered dynamically -->
          </div>
        </div>
      </div>
    </div>
  `;

  const playerWrapper = container.querySelector(".player-wrapper");
  const backBtn = container.querySelector("#watch-back-btn");
  let turntableTeardown = null;

  // Immediately render Player Loader while fetching metadata
  renderPlayerLoader(playerWrapper, {
    title: "LOADING ARCHIVE...",
    duration: 0,
    state: "loading",
  });

  const thisRenderId = ++watchRenderCounter;
  const initialCommId = store.getState().activeCommunityId;

  const teardownPlayer = () => {
    if (turntableTeardown) {
      try {
        turntableTeardown();
      } catch (err) {}
      turntableTeardown = null;
    }
    const mediaEls = (playerWrapper ? Array.from(playerWrapper.querySelectorAll("audio, video")) : []).concat(
      Array.from(document.querySelectorAll("audio, video"))
    );
    mediaEls.forEach((el) => {
      try {
        el.pause();
        el.muted = true;
        el.currentTime = 0;
        el.removeAttribute("src");
        el.load();
      } catch (err) {}
    });
  };

  const onMediaStop = () => {
    teardownPlayer();
  };
  window.addEventListener("media:stop-all", onMediaStop);
  window.addEventListener("community:changed", onMediaStop);

  backBtn?.addEventListener("click", () => {
    teardownPlayer();
    store.setView("explore");
  });

  // Clean up if view changes in store or community switches
  const unsubView = store.subscribe((st) => {
    if (st.activeView !== "watch" || st.activeVideoId !== videoId || st.activeCommunityId !== initialCommId) {
      teardownPlayer();
      window.removeEventListener("media:stop-all", onMediaStop);
      window.removeEventListener("community:changed", onMediaStop);
      unsubView();
    }
  });

  const detailsContainer = container.querySelector("#video-details-container");
  const commentsContainer = container.querySelector("#video-comments-container");
  const upNextContainer = container.querySelector("#up-next-videos-list");

  let currentVideo = null;
  let isLiked = false;

  try {
    // Fetch video details (also triggers view count increment and watch history on backend)
    const video = await api.getVideoById(videoId);

    // Abort if user switched community or navigated away while fetching metadata
    if (
      thisRenderId !== watchRenderCounter ||
      store.getState().activeView !== "watch" ||
      store.getState().activeVideoId !== videoId ||
      store.getState().activeCommunityId !== initialCommId
    ) {
      teardownPlayer();
      return;
    }

    currentVideo = video;
    updateVideoSeo(video);

    const activeCommunity = store.getState().activeCommunity;
    const activeCommId = store.getState().activeCommunityId?.toString() || null;
    const videoCommId = (video.community?._id || video.community)?.toString() || null;

    // Check if the video belongs to the current community context
    const belongsToCurrentContext = activeCommId
      ? (videoCommId === activeCommId)
      : (!videoCommId);

    if (!belongsToCurrentContext) {
      teardownPlayer();
      const originName = video.community?.name || "Community Vault";
      const currentName = activeCommunity?.name || "Your Community";

      detailsContainer.innerHTML = "";
      commentsContainer.innerHTML = "";
      upNextContainer.innerHTML = "";

      playerWrapper.innerHTML = `
        <div style="background: #111; border: var(--border-thick); padding: 48px 24px; text-align: center; color: #fff;">
          <div style="display: inline-block; background: var(--tape-orange); color: #000; font-family: var(--font-mono); font-size: 0.75rem; font-weight: 800; padding: 4px 10px; margin-bottom: 14px;">
            COMMUNITY CONTEXT MISMATCH
          </div>
          <h2 style="font-family: var(--font-sans); font-size: 1.6rem; font-weight: 900; margin: 0 0 10px; color: #fff; text-transform: uppercase;">
            Tape Not In This Community
          </h2>
          <p style="font-family: var(--font-mono); font-size: 0.9rem; color: #aaa; max-width: 560px; margin: 0 auto 24px; line-height: 1.6;">
            &ldquo;<strong>${escapeHtml(video.title)}</strong>&rdquo; is catalogued exclusively under <strong>${escapeHtml(originName)}</strong>.<br />
            You are currently tuned into <strong>${escapeHtml(currentName)}</strong>.
          </p>
          <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
            <button class="btn btn-primary" id="watch-switch-origin-btn">
              Switch to ${escapeHtml(originName)} &rarr;
            </button>
            <button class="btn btn-secondary" id="watch-back-shelf-btn">
              Return to ${escapeHtml(currentName)} Shelf
            </button>
          </div>
        </div>
      `;

      playerWrapper.querySelector("#watch-switch-origin-btn")?.addEventListener("click", () => {
        if (video.community?._id) {
          store.setActiveCommunity(video.community);
        } else {
          store.setActiveCommunity(null);
        }
        store.setView("watch", { videoId: video._id });
      });

      playerWrapper.querySelector("#watch-back-shelf-btn")?.addEventListener("click", () => {
        store.setView("home");
      });
      return;
    }

    // Strictly classify post vs audio vs video
    const fileExt = (video.videoFile || "").split("?")[0].toLowerCase();
    const isVideoFile = /\.(mp4|webm|mov|mkv|avi|m4v|3gp|flv|wmv)$/i.test(fileExt);
    const isAudioFile = /\.(mp3|wav|ogg|flac|m4a|aac|wma|opus|weba)$/i.test(fileExt);
    const isPost = video.mediaType === "post" || (!video.mediaType && /\.(jpe?g|png|gif|webp|svg)$/i.test(fileExt));
    const isSong = !isPost && !isVideoFile && (video.mediaType === "audio" || isAudioFile);

    let currentMode = isSong ? "audio" : "video";
    let playbackTime = 0;

    function mountActivePlayer(mode) {
      teardownPlayer();
      if (isPost) {
        playerWrapper.classList.add("is-post-mode");
        playerWrapper.classList.remove("is-portrait-player", "is-landscape-player", "is-audio-player");
        const postImgSrc = video.thumbnail || video.videoFile;
        playerWrapper.innerHTML = `
          <div class="retro-image-post-viewer">
            <div class="retro-post-topbar">
              <div style="display: flex; align-items: center; gap: 8px;">
                <span class="retro-post-pill">POST STILL</span>
                <span style="font-weight: 700; color: #FFFFFF;">RETROTAPE ARCHIVE // PHOTO CAPTURE</span>
              </div>
              <div>
                <a href="${postImgSrc}" target="_blank" rel="noopener noreferrer" style="color: #FFFFFF; font-size: 0.75rem; text-decoration: none; padding: 4px 10px; background: #222; border: 1px solid #444; display: inline-flex; align-items: center; gap: 4px; font-family: var(--font-mono);">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                  <span>FULL IMAGE</span>
                </a>
              </div>
            </div>
            <div class="retro-post-img-container" id="retro-post-img-container">
              <div class="retro-post-blur-bg" style="background-image: url('${postImgSrc}');"></div>
              <img src="${postImgSrc}" alt="${escapeHtml(video.title)}" class="retro-post-main-img" id="retro-post-main-img" />
            </div>
          </div>
        `;

        const imgEl = playerWrapper.querySelector("#retro-post-main-img");
        const containerEl = playerWrapper.querySelector("#retro-post-img-container");
        if (imgEl && containerEl) {
          const syncImageOrientation = () => {
            const isPortrait = imgEl.naturalHeight > imgEl.naturalWidth;
            if (isPortrait) {
              containerEl.classList.add("is-portrait");
              containerEl.classList.remove("is-landscape");
              playerWrapper.classList.add("is-portrait-post");
              playerWrapper.classList.remove("is-landscape-post");
            } else {
              containerEl.classList.add("is-landscape");
              containerEl.classList.remove("is-portrait");
              playerWrapper.classList.add("is-landscape-post");
              playerWrapper.classList.remove("is-portrait-post");
            }
          };
          if (imgEl.complete && imgEl.naturalWidth > 0) {
            syncImageOrientation();
          } else {
            imgEl.addEventListener("load", syncImageOrientation);
          }
        }
        return;
      }

      playerWrapper.classList.remove("is-post-mode", "is-portrait-post", "is-landscape-post", "is-audio-player", "is-portrait-player", "is-landscape-player");

      currentMode = mode;
      turntableTeardown = renderRetroTurntable(playerWrapper, video, {
        mode: mode,
        initialTime: playbackTime,
        onTimeUpdate: (t) => {
          playbackTime = t;
        },
        onModeSwitch: (curTime) => {
          playbackTime = curTime || playbackTime;
          const nextMode = currentMode === "video" ? "audio" : "video";
          mountActivePlayer(nextMode);
        },
      });
    }

    mountActivePlayer(currentMode);

    const owner = video.owner || {};
    const currentUser = store.getState().currentUser;
    const isOwner = currentUser && (currentUser._id === owner._id || currentUser.id === owner._id);

    // Render Video Details
    detailsContainer.innerHTML = `
      <div style="display: flex; align-items: center; gap: 10px; margin: 18px 0 12px; flex-wrap: wrap;">
        <h1 class="watch-title" style="margin: 0;">${escapeHtml(video.title)}</h1>
        ${
          isPost
            ? `<span class="tape-card-song-badge tape-card-post-badge">🖼️ IMAGE POST</span>`
            : isSong
            ? `<span class="tape-card-song-badge tape-card-audio-badge"><span class="mini-disk-icon"></span> AUDIO TRACK</span>`
            : `<span class="tape-card-song-badge tape-card-video-badge">📹 VIDEO TAPE</span>`
        }
      </div>

      <div class="watch-meta-bar">
        <!-- Channel Info -->
        <div class="channel-info-row">
          <img 
            src="${getAvatarUrl(owner.avatar, owner.fullName || owner.username)}" 
            alt="Channel Avatar" 
            class="channel-avatar-md"
            id="watch-channel-avatar"
            style="cursor: pointer;"
          />
          <div class="channel-name-col">
            <h4 id="watch-channel-name" style="cursor: pointer;">${escapeHtml(owner.fullName || owner.username || "Creator")}</h4>
            <div class="channel-sub-count">@${escapeHtml(owner.username || "user")}</div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="watch-action-buttons">
          <!-- Like Button -->
          <button class="action-pill-btn" id="watch-like-btn" title="Like this stream">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
            </svg>
            <span id="watch-like-label">Like</span>
          </button>

          <!-- Add to Playlist -->
          <button class="action-pill-btn" id="watch-playlist-btn" title="Add to Playlist">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="8" y1="6" x2="21" y2="6"></line>
              <line x1="8" y1="12" x2="21" y2="12"></line>
              <line x1="8" y1="18" x2="21" y2="18"></line>
              <line x1="3" y1="6" x2="3.01" y2="6"></line>
              <line x1="3" y1="12" x2="3.01" y2="12"></line>
              <line x1="3" y1="18" x2="3.01" y2="18"></line>
            </svg>
            <span>Save</span>
          </button>

          <!-- Watch Later Quick Action -->
          <button class="action-pill-btn" id="watch-later-quick-btn" title="Save to Watch Later">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span id="watch-later-quick-label">Watch Later</span>
          </button>

          <!-- Share Button -->
          <button class="action-pill-btn" id="watch-share-btn" title="Share Stream">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
            <span>Share</span>
          </button>

          <!-- Owner Actions: Toggle Publish, Edit, Delete -->
          ${
            isOwner
              ? `
            <button class="action-pill-btn" id="watch-publish-toggle-btn">
              ${video.isPublished ? "Status: Public" : "Status: Draft"}
            </button>
            <button class="action-pill-btn" id="watch-edit-btn" style="color: var(--neon-lime);">
              Edit
            </button>
            <button class="action-pill-btn" id="watch-delete-btn" style="color: var(--neon-coral);">
              Delete
            </button>
          `
              : ""
          }
        </div>
      </div>

      <!-- Description Box -->
      <div class="watch-description-box">
        <div class="desc-stats">
          <span>${formatViews(video.views)}</span>
          <span>•</span>
          <span>Published ${formatTimeAgo(video.createdAt)}</span>
          ${video.duration ? `<span>• Duration: ${formatDuration(video.duration)}</span>` : ""}
        </div>
        <p style="white-space: pre-wrap;">${escapeHtml(video.description || "No description provided.")}</p>
        ${
          Array.isArray(video.tags) && video.tags.length > 0
            ? `
          <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border-subtle);">
            ${video.tags
              .map((tag) => `<button class="pill-tag watch-tag-pill" data-tag="${escapeHtml(tag)}" style="cursor: pointer;">#${escapeHtml(tag)}</button>`)
              .join("")}
          </div>
        `
            : ""
        }
      </div>
    `;

    // Channel link click
    const routeToChannel = () => {
      if (owner.username) {
        store.setView("channel", { username: owner.username });
      }
    };
    detailsContainer.querySelector("#watch-channel-avatar")?.addEventListener("click", routeToChannel);
    detailsContainer.querySelector("#watch-channel-name")?.addEventListener("click", routeToChannel);

    // Tag pills click -> Explore with tag
    detailsContainer.querySelectorAll(".watch-tag-pill").forEach((tagBtn) => {
      tagBtn.addEventListener("click", () => {
        const tag = tagBtn.getAttribute("data-tag");
        if (tag) {
          store.setView("explore", { tag });
        }
      });
    });



    // Like button
    const likeBtn = detailsContainer.querySelector("#watch-like-btn");
    const likeLabel = detailsContainer.querySelector("#watch-like-label");
    likeBtn?.addEventListener("click", async () => {
      if (!store.getState().isAuthenticated) {
        window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
        showToast("Sign in to like this video", "info");
        return;
      }
      try {
        const res = await api.toggleVideoLike(videoId);
        isLiked = res.isLiked;
        if (isLiked) {
          likeBtn.classList.add("active");
          likeLabel.textContent = "Liked";
          showToast("Added to Liked Videos", "success");
        } else {
          likeBtn.classList.remove("active");
          likeLabel.textContent = "Like";
          showToast("Removed from Liked Videos", "info");
        }
      } catch (err) {
        showToast(err.message || "Failed to toggle like", "error");
      }
    });

    // Share button
    detailsContainer.querySelector("#watch-share-btn")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(window.location.href);
      showToast("Video link copied to clipboard!", "success");
    });

    // Add to playlist button
    detailsContainer.querySelector("#watch-playlist-btn")?.addEventListener("click", () => {
      if (!store.getState().isAuthenticated) {
        window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
        showToast("Sign in to manage playlists", "info");
        return;
      }
      openAddToPlaylistDialog(videoId);
    });

    // Quick Watch Later button
    const watchLaterBtn = detailsContainer.querySelector("#watch-later-quick-btn");
    const watchLaterLabel = detailsContainer.querySelector("#watch-later-quick-label");
    if (watchLaterBtn && store.getState().isAuthenticated) {
      const u = store.getState().currentUser;
      api.getUserPlaylists(u._id).then((pls) => {
        const wl = (pls || []).find((p) => p.name.toLowerCase() === "watch later");
        if (wl) {
          const inWL = (wl.videos || []).some((v) => (v._id || v) === videoId);
          if (inWL) {
            watchLaterLabel.textContent = "In Watch Later ✓";
            watchLaterBtn.style.color = "var(--tape-orange)";
          }
        }
      }).catch(() => {});

      watchLaterBtn.addEventListener("click", async () => {
        try {
          const pls = await api.getUserPlaylists(u._id);
          const wl = (pls || []).find((p) => p.name.toLowerCase() === "watch later");
          if (!wl) {
            showToast("Watch Later playlist not found", "error");
            return;
          }
          const inWL = (wl.videos || []).some((v) => (v._id || v) === videoId);
          if (inWL) {
            await api.removeVideoFromPlaylist(videoId, wl._id);
            watchLaterLabel.textContent = "Watch Later";
            watchLaterBtn.style.color = "";
            showToast("Removed from Watch Later", "info");
          } else {
            await api.addVideoToPlaylist(videoId, wl._id);
            watchLaterLabel.textContent = "In Watch Later ✓";
            watchLaterBtn.style.color = "var(--tape-orange)";
            showToast("Added to Watch Later queue!", "success");
          }
        } catch (err) {
          showToast(err.message || "Failed to update Watch Later", "error");
        }
      });
    } else if (watchLaterBtn) {
      watchLaterBtn.addEventListener("click", () => {
        window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
        showToast("Sign in to save to Watch Later", "info");
      });
    }

    // Owner action: Toggle Publish
    detailsContainer.querySelector("#watch-publish-toggle-btn")?.addEventListener("click", async (e) => {
      try {
        const updated = await api.togglePublishStatus(videoId);
        e.target.textContent = updated.isPublished ? "Status: Public" : "Status: Draft";
        window.dispatchEvent(new CustomEvent("tags:updated"));
        showToast(updated.isPublished ? "Stream set to Public" : "Stream set to Draft/Private", "success");
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    // Owner action: Edit Video
    detailsContainer.querySelector("#watch-edit-btn")?.addEventListener("click", () => {
      openEditVideoDialog(video);
    });

    // Owner action: Delete Video
    detailsContainer.querySelector("#watch-delete-btn")?.addEventListener("click", async () => {
      if (confirm("Are you sure you want to delete this video? This cannot be undone.")) {
        try {
          await api.deleteVideo(videoId);
          window.dispatchEvent(new CustomEvent("tags:updated"));
          showToast("Video deleted successfully", "success");
          store.setView("dashboard");
        } catch (err) {
          showToast(err.message || "Failed to delete video", "error");
        }
      }
    });

    // Render Comments Section
    renderCommentsSection(commentsContainer, videoId);

    // Fetch Up Next Videos (strictly scoped to the active/video community vault)
    const targetCommId = videoCommId || activeCommId || null;
    loadUpNextVideos(upNextContainer, videoId, targetCommId);

  } catch (error) {
    console.error("Watch video error:", error);
    detailsContainer.innerHTML = `
      <div class="empty-state">
        <h3 style="color: var(--neon-coral);">Error Loading Stream</h3>
        <p>${error.message || "Could not retrieve video from server"}</p>
        <button class="btn btn-primary" id="watch-error-back-btn">Return to Catalog</button>
      </div>
    `;
    detailsContainer.querySelector("#watch-error-back-btn")?.addEventListener("click", () => store.setView("explore"));
  }
}



// Comments Section Management
async function renderCommentsSection(container, videoId) {
  const isAuth = store.getState().isAuthenticated;
  const currentUser = store.getState().currentUser;
  const userInitials = isAuth ? getInitials(currentUser?.fullName || currentUser?.username || "User") : "UV";

  container.innerHTML = `
    <div class="comments-component">
      <!-- Tag: ■ COMPONENT — COMMENTS -->
      <div class="comments-component-tag">
        <span class="vault-orange-box"></span>
        <span>COMPONENT — COMMENTS</span>
      </div>

      <!-- Header Row: COMMENTS [ 1 ] and [ Newest ] [ Top ] -->
      <div class="comments-header-row">
        <div class="comments-title-wrap">
          <h3 class="comments-main-title">COMMENTS</h3>
          <span class="comments-count-badge" id="comments-total-badge">0</span>
        </div>

        <div class="comments-sort-group" role="tablist">
          <button class="comments-sort-btn active" id="btn-sort-newest">Newest</button>
          <button class="comments-sort-btn" id="btn-sort-top">Top</button>
        </div>
      </div>

      <!-- Comment Compose Card -->
      <div class="comment-compose-card">
        <div class="comment-compose-inner">
          <div class="comment-user-avatar-square">
            ${
              isAuth && currentUser?.avatar
                ? `<img src="${currentUser.avatar}" alt="Avatar" />`
                : `<span>${userInitials}</span>`
            }
          </div>
          <textarea
            class="comment-compose-textarea"
            id="new-comment-input"
            placeholder="${isAuth ? "Write a cyberpunk signal or comment..." : "Sign in to leave a signal or comment..."}"
            ${isAuth ? "" : "disabled"}
          ></textarea>
        </div>
        <div class="comment-compose-actions">
          <button type="button" class="btn-comment-cancel" id="comment-cancel-btn">Cancel</button>
          <button type="button" class="btn-comment-post" id="post-comment-btn" ${isAuth ? "" : "disabled"}>Post</button>
        </div>
      </div>

      <!-- Comments List Area -->
      <div id="comments-list-wrapper">
        <div style="text-align: center; padding: 30px 0; font-family: var(--font-mono); color: var(--text-muted);">
          Loading tape comments...
        </div>
      </div>
    </div>
  `;

  const inputEl = container.querySelector("#new-comment-input");
  const postBtn = container.querySelector("#post-comment-btn");
  const cancelBtn = container.querySelector("#comment-cancel-btn");
  const listEl = container.querySelector("#comments-list-wrapper");
  const totalBadge = container.querySelector("#comments-total-badge");
  const sortNewestBtn = container.querySelector("#btn-sort-newest");
  const sortTopBtn = container.querySelector("#btn-sort-top");

  let currentSort = "newest";

  cancelBtn?.addEventListener("click", () => {
    inputEl.value = "";
  });

  sortNewestBtn?.addEventListener("click", () => {
    currentSort = "newest";
    sortNewestBtn.classList.add("active");
    sortTopBtn.classList.remove("active");
    loadComments();
  });

  sortTopBtn?.addEventListener("click", () => {
    currentSort = "top";
    sortTopBtn.classList.add("active");
    sortNewestBtn.classList.remove("active");
    loadComments();
  });

  async function loadComments() {
    try {
      const res = await api.getVideoComments(videoId, 1, 50);
      let comments = res.comments || [];
      totalBadge.textContent = res.total || comments.length || 0;

      if (currentSort === "top") {
        comments = [...comments].sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0));
      }

      if (comments.length === 0) {
        listEl.innerHTML = `
          <div class="comment-empty-tag">STATE — NO COMMENTS YET</div>
          <div class="comment-empty-dashed-box">
            <h4 class="comment-empty-title">The tape is quiet.</h4>
            <p class="comment-empty-sub">Be the first to leave a signal.</p>
          </div>
        `;
        return;
      }

      const activeUser = store.getState().currentUser;

      listEl.innerHTML = comments
        .map((comment) => {
          const author = comment.owner || {};
          const isAuthor = activeUser && (activeUser._id === author._id || activeUser.id === author._id);
          const authorInitials = getInitials(author.fullName || author.username || "User");
          const isLiked = Boolean(comment.isLiked);

          return `
            <div class="comment-card-item" data-comment-id="${comment._id}">
              <div class="comment-item-avatar">
                ${
                  author.avatar
                    ? `<img src="${author.avatar}" alt="Avatar" />`
                    : `<span>${authorInitials}</span>`
                }
              </div>
              <div class="comment-item-content-wrap">
                <div class="comment-item-author-line">
                  <span class="comment-item-author-name">${escapeHtml(author.fullName || author.username || "Creator")}</span>
                  <span class="comment-item-timestamp">${formatTimeAgo(comment.createdAt)}</span>
                </div>
                <div class="comment-item-text" id="comment-text-${comment._id}">${escapeHtml(comment.content)}</div>
                
                <div class="comment-item-actions-group">
                  <button class="comment-btn-segment like-comment-btn ${isLiked ? "liked" : ""}" data-id="${comment._id}">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="${isLiked ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.5"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>
                    <span>Like</span>
                  </button>
                  ${
                    isAuthor
                      ? `
                    <button class="comment-btn-segment edit-comment-btn" data-id="${comment._id}">
                      Edit
                    </button>
                    <button class="comment-btn-segment delete-comment-btn" data-id="${comment._id}">
                      Delete
                    </button>
                  `
                      : ""
                  }
                </div>
              </div>
            </div>
          `;
        })
        .join("");

      // Comment Like
      listEl.querySelectorAll(".like-comment-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!store.getState().isAuthenticated) {
            showToast("Sign in to like comments", "info");
            return;
          }
          const cId = btn.getAttribute("data-id");
          try {
            const res = await api.toggleCommentLike(cId);
            showToast(res.isLiked ? "Comment liked" : "Comment unliked", "info");
            loadComments();
          } catch (e) {
            showToast(e.message, "error");
          }
        });
      });

      // Comment Delete
      listEl.querySelectorAll(".delete-comment-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (confirm("Delete this comment?")) {
            const cId = btn.getAttribute("data-id");
            try {
              await api.deleteComment(cId);
              showToast("Comment deleted", "success");
              loadComments();
            } catch (e) {
              showToast(e.message, "error");
            }
          }
        });
      });

      // Comment Edit
      listEl.querySelectorAll(".edit-comment-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const cId = btn.getAttribute("data-id");
          const textEl = listEl.querySelector(`#comment-text-${cId}`);
          if (!textEl) return;
          const currentText = textEl.textContent.trim();
          const newText = prompt("Edit comment:", currentText);
          if (newText && newText.trim() !== currentText) {
            api.updateComment(cId, newText.trim()).then(() => {
              showToast("Comment updated", "success");
              loadComments();
            }).catch((err) => showToast(err.message, "error"));
          }
        });
      });
    } catch (e) {
      console.warn("Comments load error:", e);
      listEl.innerHTML = `<p style="color: var(--text-muted); font-family: var(--font-mono); padding: 20px 0;">Failed to load comments</p>`;
    }
  }

  postBtn?.addEventListener("click", async () => {
    const content = inputEl.value.trim();
    if (!content) return;
    try {
      await api.addComment(videoId, content);
      inputEl.value = "";
      showToast("Comment added!", "success");
      loadComments();
    } catch (e) {
      showToast(e.message || "Failed to post comment", "error");
    }
  });

  loadComments();
}

// Up Next / Related Videos (strictly scoped to active/video community vault)
async function loadUpNextVideos(container, currentVideoId, communityId) {
  try {
    const activeCommId = store.getState().activeCommunityId?.toString() || null;
    const targetCommId = communityId ? communityId.toString() : activeCommId;

    const res = await api.getAllVideos({
      page: 1,
      limit: 12,
      sortBy: "views",
      communityId: targetCommId || "null",
    });

    // Defense-in-depth: exclude current playing video AND ensure strict community match
    const videos = (res?.videos || []).filter((v) => {
      if (v._id === currentVideoId) return false;
      const vCommId = (v.community?._id || v.community)?.toString() || null;
      if (targetCommId) {
        return vCommId === targetCommId;
      }
      return !vCommId;
    });

    if (videos.length === 0) {
      container.innerHTML = `<div style="padding: 16px 8px; color: var(--text-muted); font-size: 0.85rem; font-family: var(--font-mono); line-height: 1.5;">No other tapes in this community vault</div>`;
      return;
    }

    container.innerHTML = videos
      .slice(0, 8)
      .map((video) => `
      <div class="upnext-tape-item" data-upnext-id="${video._id}">
        <div class="upnext-tape-thumb">
          <img src="${getThumbnailUrl(video.thumbnail)}" alt="thumb" />
          <div class="upnext-tape-badge">${formatDuration(video.duration)}</div>
        </div>
        <div style="flex: 1; min-width: 0;">
          <h5 class="upnext-tape-title" title="${escapeHtml(video.title)}">
            ${escapeHtml(video.title)}
          </h5>
          <div class="upnext-tape-channel">
            ${escapeHtml(video.owner?.fullName || video.owner?.username || "Creator")}
          </div>
          <div class="upnext-tape-views">
            ${formatViews(video.views)}
          </div>
        </div>
      </div>
    `)
      .join("");

    container.querySelectorAll("[data-upnext-id]").forEach((card) => {
      card.addEventListener("click", () => {
        const nextId = card.getAttribute("data-upnext-id");
        store.setView("watch", { videoId: nextId });
      });
    });
  } catch (e) {
    console.warn("Could not load up next videos:", e);
  }
}

// Add to Playlist Dialog (Brutalist Retro Theme)
async function openAddToPlaylistDialog(videoId) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay open";

  const user = store.getState().currentUser;
  let playlists = [];
  try {
    playlists = await api.getUserPlaylists(user._id);
  } catch (e) {
    console.warn("Error fetching playlists:", e);
  }

  // Sort: Watch Later first
  playlists.sort((a, b) => {
    if (a.name.toLowerCase() === "watch later") return -1;
    if (b.name.toLowerCase() === "watch later") return 1;
    return 0;
  });

  overlay.innerHTML = `
    <div class="modal-dialog" style="max-width: 520px; border: var(--border-thick); box-shadow: 8px 8px 0px #000;">
      <div class="modal-header" style="background: #000; color: #fff; border-bottom: var(--border-thick); padding: 16px 20px;">
        <div>
          <div style="font-family: var(--font-mono); font-size: 0.72rem; font-weight: 800; color: var(--tape-orange); letter-spacing: 0.1em;">
            VAULT // CASSETTE SHELF
          </div>
          <h3 class="modal-title" style="font-family: var(--font-sans); font-size: 1.3rem; font-weight: 900; color: #fff; margin: 0;">
            Save Video to Mixtape
          </h3>
        </div>
        <button class="modal-close-btn" style="color: #fff; font-size: 1.6rem; font-weight: 900;">&times;</button>
      </div>

      <div class="modal-body" style="padding: 20px; background: #FFFFFF;">
        <div id="dialog-playlist-list" style="margin-bottom: 20px; max-height: 250px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px;">
          ${
            playlists.length === 0
              ? `<p style="color: #666; font-family: var(--font-mono); font-size: 0.85rem; text-align: center; padding: 20px 0;">No playlists found on your shelf.</p>`
              : playlists
                  .map((pl) => {
                    const isAdded = pl.videos?.some((v) => (v._id || v) === videoId);
                    const isWL = pl.name.toLowerCase() === "watch later";
                    const cover = getPlaylistCoverUrl(pl.videos, pl.name);
                    return `
                <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border: 1.5px solid #000; background: ${isAdded ? "var(--bg-canvas)" : "#FFFFFF"}; box-shadow: 2px 2px 0px #000;">
                  <div style="display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1;">
                    <img src="${cover}" alt="cover" style="width: 44px; height: 30px; object-fit: cover; border: 1px solid #000; flex-shrink: 0;" />
                    <div style="min-width: 0;">
                      <div style="font-family: var(--font-sans); font-weight: 800; font-size: 0.95rem; color: #000; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        ${escapeHtml(pl.name)}
                        ${isWL ? `<span style="font-family: var(--font-mono); font-size: 0.65rem; background: var(--tape-orange); color: #000; padding: 1px 5px; margin-left: 6px; font-weight: 800;">DEFAULT</span>` : ""}
                      </div>
                      <div style="font-size: 0.75rem; color: #666; font-family: var(--font-mono);">${pl.videos?.length || 0} clips</div>
                    </div>
                  </div>
                  <button 
                    class="btn btn-sm ${isAdded ? "btn-danger" : "btn-primary"} toggle-pl-btn" 
                    data-pl-id="${pl._id}" 
                    data-added="${isAdded}"
                    style="border: 1.5px solid #000; box-shadow: 1px 1px 0px #000;"
                  >
                    ${isAdded ? "Remove" : "+ Add to Tape"}
                  </button>
                </div>
              `;
                  })
                  .join("")
          }
        </div>

        <!-- Create New Mixtape Form -->
        <div style="border-top: 2px solid #000; padding-top: 16px;">
          <h4 style="font-family: var(--font-sans); font-size: 0.95rem; font-weight: 900; margin-bottom: 10px; color: #000;">
            + Record New Mixtape
          </h4>
          <input type="text" id="new-pl-name-input" class="form-input" placeholder="Mixtape title (e.g. Retro Synthwave)" style="margin-bottom: 8px; border: var(--border-thick);" />
          <input type="text" id="new-pl-desc-input" class="form-input" placeholder="Liner notes / description (optional)" style="margin-bottom: 12px; border: var(--border-thick);" />
          <button class="btn btn-secondary btn-sm" id="create-new-pl-btn" style="border: var(--border-thick); font-weight: 800; width: 100%;">
            Create Tape &amp; Save
          </button>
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

  // Toggle add/remove from playlist
  overlay.querySelectorAll(".toggle-pl-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const plId = btn.getAttribute("data-pl-id");
      const isAdded = btn.getAttribute("data-added") === "true";
      try {
        if (isAdded) {
          await api.removeVideoFromPlaylist(videoId, plId);
          showToast("Removed from mixtape", "info");
        } else {
          await api.addVideoToPlaylist(videoId, plId);
          showToast("Added to mixtape!", "success");
        }
        closeDialog();
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  });

  // Create new playlist & add
  overlay.querySelector("#create-new-pl-btn")?.addEventListener("click", async () => {
    const name = overlay.querySelector("#new-pl-name-input").value.trim();
    const desc = overlay.querySelector("#new-pl-desc-input").value.trim();
    if (!name) {
      showToast("Please enter a mixtape title", "error");
      return;
    }
    try {
      const newPl = await api.createPlaylist(name, desc);
      if (newPl?._id) {
        await api.addVideoToPlaylist(videoId, newPl._id);
        showToast(`Created "${name}" & added clip!`, "success");
      }
      closeDialog();
    } catch (err) {
      showToast(err.message || "Failed to create playlist", "error");
    }
  });
}

// Edit Video Details Dialog
function openEditVideoDialog(video) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay open";

  overlay.innerHTML = `
    <div class="modal-dialog">
      <div class="modal-header">
        <h3 class="modal-title">Edit Video Details</h3>
        <button class="modal-close-btn">&times;</button>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label class="form-label">Video Title</label>
          <input type="text" id="edit-video-title" class="form-input" value="${escapeHtml(video.title)}" />
        </div>
        <div class="form-group">
          <label class="form-label">Description</label>
          <textarea id="edit-video-desc" class="form-textarea" rows="4">${escapeHtml(video.description)}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">Video Tags (Comma separated)</label>
          <input type="text" id="edit-video-tags" class="form-input" value="${escapeHtml(Array.isArray(video.tags) ? video.tags.join(", ") : "")}" placeholder="e.g. gaming, synthwave, cyberpunk" />
        </div>
        <div class="form-group">
          <label class="form-label">Replace Thumbnail (Optional)</label>
          <input type="file" id="edit-video-thumb" accept="image/*" class="form-input" />
        </div>
        <button class="btn btn-primary" id="save-video-edit-btn" style="width: 100%;">
          Save Changes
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

  overlay.querySelector("#save-video-edit-btn")?.addEventListener("click", async () => {
    const title = overlay.querySelector("#edit-video-title").value.trim();
    const description = overlay.querySelector("#edit-video-desc").value.trim();
    const tags = overlay.querySelector("#edit-video-tags").value.trim();
    const thumbFile = overlay.querySelector("#edit-video-thumb").files[0];

    try {
      await api.updateVideo(video._id, { title, description, tags, thumbnailFile: thumbFile });
      window.dispatchEvent(new CustomEvent("tags:updated"));
      showToast("Video updated successfully", "success");
      closeDialog();
      store.setView("watch", { videoId: video._id });
    } catch (err) {
      showToast(err.message || "Failed to update video", "error");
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
