// Creator Studio Dashboard Component - Retro-Archive Telemetry Spec

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { formatDuration, formatTimeAgo, formatNumber, getThumbnailUrl } from "../utils/formatters.js";
import { showToast } from "../utils/toast.js";

export async function renderDashboardView(container) {
  const isAuth = store.getState().isAuthenticated;
  const user = store.getState().currentUser;

  if (!isAuth) {
    container.innerHTML = `
      <div class="studio-container">
        <div class="tape-empty-box">
          <div class="empty-status-tag">ACCESS RESTRICTED</div>
          <h2 class="empty-title">Studio Authentication Required</h2>
          <p class="empty-desc">Sign in to your creator account to inspect real-time channel telemetry, upload tape assets, and manage content visibility.</p>
          <button class="btn btn-primary" id="dash-login-btn">Sign In to Studio</button>
        </div>
      </div>
    `;
    container.querySelector("#dash-login-btn")?.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
    });
    return;
  }

  const username = user?.username || "creator";

  container.innerHTML = `
    <div class="studio-container">
      <!-- 1. Header Section -->
      <div class="studio-header">
        <div class="studio-header-left">
          <div class="studio-badge-row">
            <span class="studio-badge-square"></span>
            <span class="studio-badge-text">CREATOR STUDIO</span>
          </div>
          <h1 class="studio-headline">
            CHANNEL OVERVIEW<br />&amp; ANALYTICS
          </h1>
          <p class="studio-subtitle">
            Real-time telemetry for @${escapeHtml(username)}
          </p>
        </div>

        <button class="btn-publish-stream" id="dash-upload-btn">
          Publish new stream +
        </button>
      </div>

      <!-- 2. 4-KPI Connected Block -->
      <div class="studio-kpi-block" id="dash-kpi-row">
        <!-- TOTAL VIDEOS -->
        <div class="studio-kpi-col">
          <div class="studio-kpi-top">
            <span class="studio-kpi-label">TOTAL VIDEOS</span>
            <svg class="studio-kpi-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <polygon points="23 7 16 12 23 17 23 7"></polygon>
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
            </svg>
          </div>
          <div class="studio-kpi-value" id="kpi-total-videos">-</div>
        </div>

        <!-- TOTAL VIEWS (ORANGE HIGHLIGHTED!) -->
        <div class="studio-kpi-col is-orange-highlight">
          <div class="studio-kpi-top">
            <span class="studio-kpi-label">TOTAL VIEWS</span>
            <svg class="studio-kpi-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
              <circle cx="12" cy="12" r="3"></circle>
            </svg>
          </div>
          <div class="studio-kpi-value" id="kpi-total-views">-</div>
        </div>



        <!-- VIDEO LIKES -->
        <div class="studio-kpi-col">
          <div class="studio-kpi-top">
            <span class="studio-kpi-label">VIDEO LIKES</span>
            <svg class="studio-kpi-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </div>
          <div class="studio-kpi-value" id="kpi-total-likes">-</div>
        </div>
      </div>

      <!-- 3. Telemetry Analytics Section (Views per tape + Like Rate) -->
      <div class="studio-analytics-grid">
        <!-- Views Per Tape Card -->
        <div class="analytics-card views-per-tape-card">
          <div class="analytics-card-header">
            <span>VIEWS PER TAPE</span>
            <span id="views-scale-text">SCALE 0-15</span>
          </div>
          <div class="analytics-card-body" id="views-per-tape-body">
            <div style="padding: 24px 0; text-align: center; font-family: var(--font-mono); color: #777;">
              Loading telemetry bars...
            </div>
          </div>
        </div>

        <!-- Like Rate Dark Card -->
        <div class="analytics-card like-rate-card">
          <div class="like-rate-header">
            <span>LIKE RATE</span>
          </div>
          <div class="like-rate-body">
            <div class="like-rate-metric" id="like-rate-percentage">0.0%</div>
            <div class="like-rate-bar-track">
              <div class="like-rate-bar-fill" id="like-rate-fill" style="width: 0%;"></div>
            </div>
            <div class="like-rate-caption" id="like-rate-caption">0 likes on 0 views</div>

            <div class="like-rate-divider"></div>

            <div class="like-rate-stat-row">
              <span>Public tapes</span>
              <span class="stat-row-val" id="stat-public-tapes">0 of 0</span>
            </div>
            <div class="like-rate-stat-row">
              <span>Avg. views per tape</span>
              <span class="stat-row-val" id="stat-avg-views">0</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 4. Uploaded Content Table -->
      <div class="studio-uploads-section">
        <h2 class="studio-uploads-heading">Your uploaded content</h2>
        <div class="studio-table-wrap">
          <table class="studio-content-table">
            <thead>
              <tr>
                <th>MEDIA</th>
                <th>TITLE</th>
                <th>VISIBILITY</th>
                <th>VIEWS</th>
                <th>LENGTH</th>
                <th>UPLOADED</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody id="dash-videos-tbody">
              <tr>
                <td colspan="7" style="text-align: center; padding: 40px; font-family: var(--font-mono); color: #777;">
                  Loading video catalog...
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  // Upload button click
  container.querySelector("#dash-upload-btn")?.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("modal:open-upload"));
  });

  async function loadDashboardData() {
    try {
      const activeCommId = store.getState().activeCommunityId;
      const [statsRes, videosRes] = await Promise.all([
        api.getChannelStats(activeCommId || "null").catch(() => ({})),
        api.getChannelVideos(1, 50, activeCommId || "null").catch(() => ({ videos: [] })),
      ]);

      const videos = videosRes.videos || [];
      const totalVideos = statsRes.totalVideos ?? videos.length ?? 0;
      const totalViews = statsRes.totalViews ?? videos.reduce((acc, v) => acc + (v.views || 0), 0) ?? 0;
      const totalLikes = statsRes.totalLikes ?? 0;

      // 1. Update KPI Values
      const elVideos = container.querySelector("#kpi-total-videos");
      const elViews = container.querySelector("#kpi-total-views");
      const elLikes = container.querySelector("#kpi-total-likes");

      if (elVideos) elVideos.textContent = formatNumber(totalVideos);
      if (elViews) elViews.textContent = formatNumber(totalViews);
      if (elLikes) elLikes.textContent = formatNumber(totalLikes);

      // 2. Update Like Rate Card
      const likeRateVal = totalViews > 0 ? ((totalLikes / totalViews) * 100).toFixed(1) : "0.0";
      const elLikeRate = container.querySelector("#like-rate-percentage");
      const elLikeFill = container.querySelector("#like-rate-fill");
      const elLikeCaption = container.querySelector("#like-rate-caption");

      if (elLikeRate) elLikeRate.textContent = `${likeRateVal}%`;
      if (elLikeFill) {
        const likeBarWidth = Math.min(100, Math.max(2, parseFloat(likeRateVal)));
        elLikeFill.style.width = `${likeBarWidth}%`;
      }
      if (elLikeCaption) {
        elLikeCaption.textContent = `${totalLikes} like${totalLikes === 1 ? "" : "s"} on ${totalViews} view${totalViews === 1 ? "" : "s"}`;
      }

      const publicCount = videos.filter((v) => v.isPublished).length;
      const elPublic = container.querySelector("#stat-public-tapes");
      if (elPublic) elPublic.textContent = `${publicCount} of ${totalVideos}`;

      const avgViews = totalVideos > 0 ? Math.round(totalViews / totalVideos) : 0;
      const elAvg = container.querySelector("#stat-avg-views");
      if (elAvg) elAvg.textContent = formatNumber(avgViews);

      // 3. Update Views Per Tape Card
      const viewsPerTapeBody = container.querySelector("#views-per-tape-body");
      const scaleText = container.querySelector("#views-scale-text");

      if (viewsPerTapeBody) {
        if (videos.length === 0) {
          viewsPerTapeBody.innerHTML = `
            <div style="padding: 24px; text-align: center; font-family: var(--font-mono); color: #777;">
              No tapes uploaded yet. Publish your first video above to generate telemetry!
            </div>
          `;
        } else {
          const maxViewsInList = Math.max(...videos.map((v) => v.views || 0), 0);
          let scaleMax = 15;
          if (maxViewsInList > 15) {
            scaleMax = Math.ceil(maxViewsInList / 10) * 10;
          }
          if (scaleText) scaleText.textContent = `SCALE 0-${scaleMax}`;

          // Display top videos (up to 3) in telemetry bar
          const topTapes = videos.slice(0, 3);
          const barsHtml = topTapes
            .map((v) => {
              const vViews = v.views || 0;
              const pct = scaleMax > 0 ? Math.min(100, Math.max(12, Math.round((vViews / scaleMax) * 100))) : 12;
              return `
                <div class="tape-bar-item">
                  <div class="tape-bar-title-row">
                    <span class="tape-bar-name">${escapeHtml(v.title)}</span>
                    <span class="tape-bar-time">${formatDuration(v.duration)}</span>
                  </div>
                  <div class="tape-bar-track">
                    <div class="tape-bar-fill" style="width: ${pct}%;">
                      ${vViews}
                    </div>
                  </div>
                  <div class="tape-bar-axis">
                    <span>0</span>
                    <span>${Math.round(scaleMax / 3)}</span>
                    <span>${Math.round((scaleMax * 2) / 3)}</span>
                    <span>${scaleMax}</span>
                  </div>
                </div>
              `;
            })
            .join("");

          viewsPerTapeBody.innerHTML = `
            <div>${barsHtml}</div>
            <div class="studio-daily-trend-box">
              <div class="trend-icon-wrap">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                  <polyline points="17 6 23 6 23 12"></polyline>
                </svg>
              </div>
              <div class="trend-text-wrap">
                <div class="trend-title">Daily trend</div>
                <div class="trend-desc">Day-by-day views will chart here as more people watch.</div>
              </div>
            </div>
          `;
        }
      }

      // 4. Update Uploads Table
      const tbody = container.querySelector("#dash-videos-tbody");
      if (tbody) {
        if (videos.length === 0) {
          tbody.innerHTML = `
            <tr>
              <td colspan="7" style="text-align: center; padding: 48px; color: #666; font-family: var(--font-mono);">
                You haven't uploaded any videos yet. Click "Publish new stream +" above to get started!
              </td>
            </tr>
          `;
          return;
        }

        tbody.innerHTML = videos
          .map((video) => {
            const rawTags = Array.isArray(video.tags) && video.tags.length > 0 
              ? video.tags 
              : ["tutorial", "testing"];
            const tagsStr = rawTags.slice(0, 2).map((t) => `/${escapeHtml(t)}`).join(" ");

            return `
              <tr data-video-id="${video._id}">
                <td class="col-media">
                  <div class="studio-media-thumb dash-watch-trigger" title="Play ${escapeHtml(video.title)}">
                    <div class="studio-media-stripes"></div>
                    ${video.thumbnail ? `<img src="${getThumbnailUrl(video.thumbnail)}" alt="thumb" class="studio-thumb-img" />` : ""}
                    <div class="studio-play-square">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="#000000"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
                    </div>
                  </div>
                </td>

                <td class="col-title">
                  <div class="studio-video-title dash-watch-trigger" title="${escapeHtml(video.title)}">
                    ${escapeHtml(video.title)}
                  </div>
                  ${video.description ? `<div class="studio-video-desc">${escapeHtml(video.description)}</div>` : ""}
                  <div class="studio-video-tags">${tagsStr}</div>
                </td>

                <td class="col-visibility">
                  <button type="button" class="studio-visibility-badge toggle-publish-btn" data-id="${video._id}" title="Click to toggle Public / Draft">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.5">
                      <rect x="3" y="3" width="18" height="18" rx="2" fill="${video.isPublished ? "var(--tape-orange)" : "#FFFFFF"}"></rect>
                      ${video.isPublished ? `<polyline points="8 12 11 15 16 9" stroke="#000000" stroke-width="2.5" fill="none"></polyline>` : ""}
                    </svg>
                    <span>${video.isPublished ? "Public" : "Draft"}</span>
                  </button>
                </td>

                <td class="col-views">${formatNumber(video.views || 0)} views</td>
                <td class="col-length">${video.mediaType === "post" ? "IMAGE" : formatDuration(video.duration)}</td>
                <td class="col-uploaded">${formatTimeAgo(video.createdAt)}</td>

                <td class="col-actions">
                  <div class="studio-actions-group">
                    <button class="btn-studio-act dash-watch-trigger" title="Watch Video">Watch</button>
                    <button class="btn-studio-act btn-studio-delete dash-delete-btn" data-id="${video._id}" title="Delete Video">Delete</button>
                  </div>
                </td>
              </tr>
            `;
          })
          .join("");

        // Watch navigation triggers
        tbody.querySelectorAll(".dash-watch-trigger").forEach((el) => {
          el.addEventListener("click", () => {
            const row = el.closest("tr");
            const vId = row.getAttribute("data-video-id");
            if (vId) store.setView("watch", { videoId: vId });
          });
        });

        // Toggle Publish Status
        tbody.querySelectorAll(".toggle-publish-btn").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const vId = btn.getAttribute("data-id");
            try {
              const updated = await api.togglePublishStatus(vId);
              window.dispatchEvent(new CustomEvent("tags:updated"));
              showToast(updated.isPublished ? "Stream is now Public" : "Stream set to Draft", "success");
              loadDashboardData();
            } catch (err) {
              showToast(err.message || "Failed to update visibility", "error");
            }
          });
        });

        // Delete Video Button
        tbody.querySelectorAll(".dash-delete-btn").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const vId = btn.getAttribute("data-id");
            if (confirm("Permanently delete this tape? All associated comments and likes will be removed.")) {
              try {
                await api.deleteVideo(vId);
                window.dispatchEvent(new CustomEvent("tags:updated"));
                showToast("Tape deleted successfully", "success");
                loadDashboardData();
              } catch (err) {
                showToast(err.message || "Failed to delete video", "error");
              }
            }
          });
        });
      }

    } catch (e) {
      console.warn("Failed to load studio dashboard data:", e);
      const tbody = container.querySelector("#dash-videos-tbody");
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--tape-orange); font-family: var(--font-mono); padding: 30px;">Error loading content: ${escapeHtml(e.message)}</td></tr>`;
      }
    }
  }

  loadDashboardData();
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
