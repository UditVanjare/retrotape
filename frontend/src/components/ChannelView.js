// Channel Profile Component
// Redesigned to exact Brutalist Tape & Telemetry specification

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { formatViews, formatDuration, formatTimeAgo, getInitials, getThumbnailUrl } from "../utils/formatters.js";
import { showToast } from "../utils/toast.js";
import { updateChannelSeo } from "../utils/seo.js";

export async function renderChannelView(container, username) {
  if (!username) {
    store.setView("home");
    return;
  }

  container.innerHTML = `
    <div class="channel-page-container">
      <div id="channel-loading-box" style="text-align: center; padding: 80px 0;">
        <div class="pulse-dot" style="margin: 0 auto 16px;"></div>
        <p style="color: var(--text-muted); font-family: var(--font-mono);">SYNCHRONIZING CREATOR ARCHIVE...</p>
      </div>
    </div>
  `;

  try {
    const channel = await api.getChannelProfile(username);
    const currentUser = store.getState().currentUser;
    const isOwner = currentUser && (currentUser.username === channel.username || currentUser._id === channel._id);

    const activeComm = store.getState().activeCommunity;
    const activeCommId = store.getState().activeCommunityId;

    // Fetch channel videos to compute total tapes and total views (scoped to active community)
    const videoRes = await api.getAllVideos({
      page: 1,
      limit: 100,
      userId: channel._id,
      communityId: activeCommId || "null",
    });
    const videos = videoRes?.videos || [];

    const tapesCount = videos.length;
    const totalViews = videos.reduce((acc, v) => acc + (Number(v.views) || 0), 0);

    // Synchronize rich channel SEO metadata and Schema.org ProfilePage
    updateChannelSeo(channel, tapesCount);

    const initials = getInitials(channel.fullName || channel.username);
    const joinedStr = formatTimeAgo(channel.createdAt);

    container.innerHTML = `
      <div class="channel-page-container">
        <!-- 1. Channel Banner Box -->
        <div class="channel-banner-box">
          ${
            channel.coverImage
              ? `<img src="${channel.coverImage}" alt="Channel Cover" class="channel-banner-img" />`
              : `<div style="width: 100%; height: 100%;"></div>`
          }
        </div>

        <!-- 2. Profile Info Bar with Overlapping Avatar -->
        <div class="channel-profile-bar">
          <div class="channel-identity-group">
            <!-- Avatar Box -->
            <div class="channel-avatar-box">
              ${
                channel.avatar
                  ? `<img src="${channel.avatar}" alt="${escapeHtml(channel.fullName || channel.username)}" class="channel-avatar-img" />`
                  : `<span class="channel-avatar-initials">${initials}</span>`
              }
            </div>

            <!-- Name and Handle -->
            <div class="channel-name-group">
              <h1 class="channel-display-name">
                ${escapeHtml(channel.fullName || channel.username)}
              </h1>
              <div class="channel-handle">
                @${escapeHtml(channel.username)}
              </div>
            </div>
          </div>

          <!-- Action Buttons: Creator Studio & Edit Profile (Owner) -->
          <div class="channel-profile-action">
            ${
              isOwner
                ? `
              <button class="btn-channel-action btn-channel-studio" id="channel-studio-btn" style="background: var(--tape-orange); color: #000;">
                Creator Studio &rarr;
              </button>
              <button class="btn-channel-action" id="channel-edit-profile-btn">
                Edit profile
              </button>
            `
                : ""
            }
          </div>
        </div>

        <!-- 3. Metrics Bar (TAPES, TOTAL VIEWS, MEMBER SINCE) -->
        <div class="channel-stats-bar">
          <div class="channel-stat-cell">
            <span class="channel-stat-label">TAPES</span>
            <span class="channel-stat-val">${tapesCount}</span>
          </div>

          <div class="channel-stat-cell stat-highlight">
            <span class="channel-stat-label">TOTAL VIEWS</span>
            <span class="channel-stat-val">${totalViews}</span>
          </div>

          <div class="channel-stat-cell">
            <span class="channel-stat-label">MEMBER SINCE</span>
            <span class="channel-stat-val" style="font-size: 1.1rem; font-family: var(--font-mono); font-weight: 700;">${joinedStr}</span>
          </div>
        </div>

        <!-- Community Scope Bar -->
        <div style="background: #f4f4f1; border-left: var(--border-thick); border-right: var(--border-thick); border-bottom: var(--border-thick); padding: 8px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-family: var(--font-mono); font-size: 0.78rem;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: ${activeComm ? "var(--tape-orange)" : "#000"};"></span>
            <span>CATALOG SCOPE: <strong>${activeComm ? escapeHtml(activeComm.name).toUpperCase() : "COMMUNITY VAULT"}</strong></span>
          </div>
          <span style="color: var(--text-muted); font-size: 0.72rem;">Showing only tapes &amp; signals uploaded to this community</span>
        </div>

        <!-- 4. Lower Layout Grid (Main Tabs Card & Channel Card Sidebar) -->
        <div class="channel-body-grid">
          <!-- Left Main Column -->
          <div class="channel-left-col">
            <!-- Attached Tabs Bar -->
            <div class="channel-tabs-bar" role="tablist">
              <button class="channel-tab-btn active" id="tab-channel-videos" role="tab" aria-selected="true">Videos</button>
              <button class="channel-tab-btn" id="tab-channel-tweets" role="tab" aria-selected="false">Community Signals</button>
            </div>

            <!-- Main Card Container -->
            <div class="channel-main-card">
              <div id="channel-tab-content-area">
                <!-- Videos Grid populated dynamically -->
              </div>
            </div>
          </div>

          <!-- Right Sidebar: Channel Card -->
          <aside class="channel-sidebar-card" aria-label="Channel Card">
            <div class="channel-sidebar-header">CHANNEL CARD</div>
            <div class="channel-sidebar-divider"></div>

            <div class="channel-sidebar-row">
              <span>Handle</span>
              <span class="sidebar-val">@${escapeHtml(channel.username)}</span>
            </div>

            <div class="channel-sidebar-divider"></div>

            <div class="channel-sidebar-row">
              <span>Joined</span>
              <span class="sidebar-val">${joinedStr}</span>
            </div>

            <!-- Bio Box with exact fallback -->
            <div class="channel-bio-box">
              ${
                channel.bio
                  ? escapeHtml(channel.bio)
                  : "No bio yet. Add one from Edit profile so people know what your channel is about."
              }
            </div>

            ${
              isOwner
                ? `
              <div class="channel-sidebar-divider"></div>
              <div class="channel-sidebar-studio-box" style="padding: 14px; background: #faf9f6; border: 2px solid #000; box-shadow: 2px 2px 0px #000;">
                <div style="font-family: var(--font-mono); font-size: 0.72rem; font-weight: 800; color: var(--tape-orange); margin-bottom: 6px;">■ CREATOR STUDIO</div>
                <div style="font-size: 0.8rem; color: #444; margin-bottom: 10px; line-height: 1.4;">Access your video uploads, telemetry analytics &amp; draft controls.</div>
                <button type="button" class="btn-channel-action" id="channel-sidebar-studio-btn" style="width: 100%; text-align: center; justify-content: center; font-size: 0.85rem; padding: 8px 12px; background: var(--tape-orange); color: #000;">
                  Open Creator Studio &rarr;
                </button>
              </div>
            `
                : ""
            }
          </aside>
        </div>
      </div>
    `;

    // Action button listeners
    const editBtn = container.querySelector("#channel-edit-profile-btn");
    editBtn?.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("modal:open-settings"));
    });

    container.querySelector("#channel-studio-btn")?.addEventListener("click", () => {
      store.setView("dashboard");
    });

    container.querySelector("#channel-sidebar-studio-btn")?.addEventListener("click", () => {
      store.setView("dashboard");
    });

    // Tab Handling
    const tabVideosBtn = container.querySelector("#tab-channel-videos");
    const tabTweetsBtn = container.querySelector("#tab-channel-tweets");
    const tabContentArea = container.querySelector("#channel-tab-content-area");

    function renderVideosTab() {
      tabVideosBtn.classList.add("active");
      tabVideosBtn.setAttribute("aria-selected", "true");
      tabTweetsBtn.classList.remove("active");
      tabTweetsBtn.setAttribute("aria-selected", "false");

      let html = `<div class="channel-videos-grid">`;

      // Render each video card
      videos.forEach((video, idx) => {
        const fileExt = (video.videoFile || "").split("?")[0].toLowerCase();
        const isVideoFile = /\.(mp4|webm|mov|mkv|avi|m4v|3gp|flv|wmv)$/i.test(fileExt);
        const isAudioFile = /\.(mp3|wav|ogg|flac|m4a|aac|wma|opus|weba)$/i.test(fileExt);
        const isPost = video.mediaType === "post" || (!video.mediaType && /\.(jpe?g|png|gif|webp|svg)$/i.test(fileExt));
        const isSong = !isPost && !isVideoFile && (video.mediaType === "audio" || isAudioFile);
        const tapeNum = isPost ? `POST ${String(idx + 1).padStart(2, "0")}` : isSong ? `TRACK ${String(idx + 1).padStart(2, "0")}` : `TAPE ${String(idx + 1).padStart(2, "0")}`;
        const durationStr = isPost ? "IMAGE" : formatDuration(video.duration || 0);
        const timeAgoStr = formatTimeAgo(video.createdAt);
        const viewsStr = `${Number(video.views) || 0} views`;

        // Format tags like /tutorial /testing
        let tagsHtml = "";
        let tagsArr = [];
        if (Array.isArray(video.tags)) {
          tagsArr = video.tags;
        } else if (typeof video.tags === "string" && video.tags.trim().length > 0) {
          tagsArr = video.tags.split(",").map((t) => t.trim()).filter(Boolean);
        }

        if (tagsArr.length > 0) {
          tagsHtml = tagsArr
            .map((t) => `/${escapeHtml(t.replace(/^#/, "").replace(/^\//, ""))}`)
            .join(" ");
        }

        html += `
          <div class="channel-tape-card" data-video-id="${video._id}">
            <!-- Card Topbar (TAPE 01, VIDEO, 00:15) -->
            <div class="channel-tape-header">
              <span>${tapeNum}</span>
              <div style="display: flex; align-items: center; gap: 6px;">
                <span class="tape-card-song-badge ${isPost ? "tape-card-post-badge" : isSong ? "tape-card-audio-badge" : "tape-card-video-badge"}">
                  ${isPost ? "POST" : isSong ? "AUDIO" : "VIDEO"}
                </span>
                <span>${durationStr}</span>
              </div>
            </div>

            <!-- Thumbnail with center orange play badge & full uncropped view -->
            <div class="channel-tape-thumb" data-play-video="${video._id}">
              ${
                video.thumbnail
                  ? `
                <div class="channel-thumb-backdrop" style="background-image: url('${getThumbnailUrl(video.thumbnail)}');"></div>
                <img src="${getThumbnailUrl(video.thumbnail)}" alt="${escapeHtml(video.title)}" class="channel-thumb-main" />
              `
                  : `<div style="width: 100%; height: 100%;"></div>`
              }
              <div class="channel-tape-play-btn" title="Play Tape">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="#000000">
                  <polygon points="6 4 20 12 6 20 6 4"></polygon>
                </svg>
              </div>
            </div>

            <!-- Card Bottom Info -->
            <div class="channel-tape-info">
              <h4 class="channel-tape-title" data-play-video="${video._id}" title="${escapeHtml(video.title)}">
                ${escapeHtml(video.title)}
              </h4>
              <div class="channel-tape-meta">
                ${viewsStr} · ${timeAgoStr}
              </div>
              ${
                tagsHtml
                  ? `<div class="channel-tape-tags">${tagsHtml}</div>`
                  : ""
              }
            </div>
          </div>
        `;
      });

      // If viewing own channel, show the dashed "+ Upload your next tape" card
      if (isOwner) {
        html += `
          <div class="channel-upload-card" id="channel-upload-trigger">
            <div class="upload-card-plus">+</div>
            <div class="upload-card-label">Upload your next tape</div>
          </div>
        `;
      }

      html += `</div>`;

      // If not owner and 0 videos
      if (!isOwner && videos.length === 0) {
        html = `
          <div class="library-empty-box">
            <div class="empty-tape-artwork" style="margin: 0 auto 16px;">
              <img src="/retro-empty-tape.svg" alt="No Tapes" />
            </div>
            <h3 class="library-empty-title">No Tapes in ${activeComm ? escapeHtml(activeComm.name) : "This Community"}</h3>
            <p class="library-empty-desc">This creator hasn't uploaded any tapes to ${activeComm ? `the &ldquo;${escapeHtml(activeComm.name)}&rdquo; community` : "this community"} yet.</p>
          </div>
        `;
      } else if (isOwner && videos.length === 0) {
        html = `
          <div style="padding: 16px; margin-bottom: 20px; border: 2px dashed #888; background: #fff8f5; font-family: var(--font-mono); font-size: 0.85rem; color: #333;">
            You have not uploaded any tapes to <strong>${activeComm ? escapeHtml(activeComm.name) : "this community"}</strong> yet. Use the card below to publish your first tape to this community!
          </div>
        ` + html;
      }

      tabContentArea.innerHTML = html;

      // Event handlers for play video
      tabContentArea.querySelectorAll("[data-play-video]").forEach((el) => {
        el.addEventListener("click", () => {
          const vId = el.getAttribute("data-play-video");
          if (vId) store.setView("watch", { videoId: vId });
        });
      });

      // Upload card handler
      tabContentArea.querySelector("#channel-upload-trigger")?.addEventListener("click", () => {
        window.dispatchEvent(new CustomEvent("modal:open-upload"));
      });
    }

    async function renderTweetsTab() {
      tabTweetsBtn.classList.add("active");
      tabTweetsBtn.setAttribute("aria-selected", "true");
      tabVideosBtn.classList.remove("active");
      tabVideosBtn.setAttribute("aria-selected", "false");

      tabContentArea.innerHTML = `<div style="text-align: center; padding: 40px 0;"><div class="pulse-dot" style="margin: 0 auto;"></div></div>`;

      try {
        const tweetRes = await api.getUserTweets(channel._id, 1, 50, activeCommId || "null");
        const tweets = tweetRes?.tweets || [];

        if (tweets.length === 0) {
          tabContentArea.innerHTML = `
            <div class="library-empty-box">
              <h3 class="library-empty-title">No Community Signals in ${activeComm ? escapeHtml(activeComm.name) : "This Community"}</h3>
              <p class="library-empty-desc">This creator has not broadcasted any signals in ${activeComm ? `the &ldquo;${escapeHtml(activeComm.name)}&rdquo; community` : "this community"} yet.</p>
              ${
                isOwner
                  ? `<button class="lib-action-btn lib-btn-orange" id="channel-compose-signal-btn">Broadcast Signal to ${activeComm ? escapeHtml(activeComm.name) : "Community"}</button>`
                  : ""
              }
            </div>
          `;
          tabContentArea.querySelector("#channel-compose-signal-btn")?.addEventListener("click", () => {
            store.setView("community");
          });
          return;
        }

        tabContentArea.innerHTML = `
          <div style="display: flex; flex-direction: column; gap: 16px;">
            ${tweets
              .map(
                (tw) => `
              <div class="library-main-card" style="padding: 18px 20px; box-shadow: 4px 4px 0px #000;">
                <p style="font-size: 1.05rem; line-height: 1.5; color: #000; margin-bottom: 12px; font-family: var(--font-sans); font-weight: 500;">
                  ${escapeHtml(tw.content)}
                </p>
                <div style="display: flex; justify-content: space-between; align-items: center; font-family: var(--font-mono); font-size: 0.8rem; color: #666;">
                  <span>Broadcasted ${formatTimeAgo(tw.createdAt)}</span>
                  <span>${tw.likesCount || 0} likes</span>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        `;
      } catch (err) {
        tabContentArea.innerHTML = `<div class="library-empty-box"><p style="color: var(--text-muted); font-family: var(--font-mono);">Failed to retrieve community signals.</p></div>`;
      }
    }

    tabVideosBtn.addEventListener("click", renderVideosTab);
    tabTweetsBtn.addEventListener("click", renderTweetsTab);

    // Initial view: Videos tab
    renderVideosTab();
  } catch (error) {
    container.innerHTML = `
      <div class="channel-page-container">
        <div class="library-main-card" style="padding: 60px 24px; text-align: center; margin-top: 40px;">
          <h2 style="font-size: 2rem; font-weight: 900; color: var(--tape-orange); margin-bottom: 8px;">CHANNEL NOT FOUND</h2>
          <p style="font-family: var(--font-mono); color: #555; margin-bottom: 24px;">${escapeHtml(error.message || "This creator archive does not exist.")}</p>
          <button class="lib-action-btn lib-btn-orange" id="channel-err-home-btn">Return to Archive Home</button>
        </div>
      </div>
    `;
    container.querySelector("#channel-err-home-btn")?.addEventListener("click", () => store.setView("home"));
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
