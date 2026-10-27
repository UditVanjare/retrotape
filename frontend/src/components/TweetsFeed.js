// Community Whispers & Updates Feed Component
// Redesigned to exact Brutalist Community Signal Specification

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { formatTimeAgo, getInitials } from "../utils/formatters.js";
import { showToast } from "../utils/toast.js";

export async function renderTweetsFeed(container) {
  const activeCommunity = store.getState().activeCommunity;
  const isAuth = store.getState().isAuthenticated;
  const currentUser = store.getState().currentUser;
  const currentUserId = currentUser?._id || currentUser?.id;
  const userInitials = isAuth ? getInitials(currentUser?.fullName || currentUser?.username || "User") : "UV";
  const userHandle = currentUser?.username ? `@${currentUser.username}` : "@user";

  const isMember = activeCommunity ? (
    !activeCommunity.isPrivate ||
    (activeCommunity.members || []).some((m) => (m._id || m).toString() === currentUserId?.toString()) ||
    activeCommunity.isMember ||
    activeCommunity.owner?._id === currentUserId ||
    activeCommunity.owner === currentUserId ||
    activeCommunity.isOwner
  ) : true;

  let activeType = "signal"; // "signal" | "announcement" | "poll"

  const titleHeading = activeCommunity ? escapeHtml(activeCommunity.name) : "CYBER WHISPERS<br />&amp; UPDATES";
  const tagLabel = activeCommunity ? `${escapeHtml(activeCommunity.name.toUpperCase())} SIGNALS` : "COMMUNITY SIGNALS";
  const descText = activeCommunity
    ? escapeHtml(activeCommunity.description || "Community micro-signals, announcements, and polls.")
    : "Connect with creators through lightweight micro-signals, announcements, and polls.";

  container.innerHTML = `
    <div class="community-whispers-container">
      <!-- Header Section -->
      <div class="community-whispers-header">
        <div>
          <div class="comments-component-tag">
            <span class="vault-orange-box"></span>
            <span>${tagLabel}</span>
          </div>
          <h1 class="community-whispers-title">
            ${titleHeading}
          </h1>
        </div>
        <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
          <p class="community-desc-text">
            ${descText}
          </p>
          ${
            activeCommunity
              ? `
            <div class="community-header-badges">
              <span class="discover-comm-badge ${activeCommunity.isPrivate ? "badge-private" : "badge-public"}">
                ${activeCommunity.isPrivate ? "🔒 PRIVATE" : "🌐 PUBLIC"}
              </span>
              <span class="community-members-pill">
                ${activeCommunity.membersCount || 1} ${(activeCommunity.membersCount || 1) === 1 ? "member" : "members"}
              </span>
            </div>
          `
              : ""
          }
        </div>
      </div>

      <!-- Main Two-Column Layout -->
      <div class="community-whispers-grid">
        <!-- Left Column: Transmit Card & Timeline Feed -->
        <div class="community-left-col">
          <!-- Transmit Card (Dark with Orange Drop Shadow) -->
          <div class="community-transmit-card">
            <div class="transmit-card-topbar">
              <span class="transmit-title">TRANSMIT A NEW SIGNAL</span>
              <div class="transmit-type-tabs" role="tablist">
                <button type="button" class="transmit-type-btn active" id="tab-type-signal">Signal</button>
                <button type="button" class="transmit-type-btn" id="tab-type-announcement">Announcement</button>
                <button type="button" class="transmit-type-btn" id="tab-type-poll">Poll</button>
              </div>
            </div>

            <div class="transmit-input-row">
              <div class="transmit-avatar-box">
                ${
                  isAuth && currentUser?.avatar
                    ? `<img src="${currentUser.avatar}" alt="Avatar" />`
                    : `<span>${userInitials}</span>`
                }
              </div>
              <textarea
                class="transmit-textarea"
                id="tweet-compose-input"
                placeholder="${isAuth ? "Broadcast a message to the stream community..." : "Sign in to broadcast community signals..."}"
                ${isAuth ? "" : "disabled"}
                maxlength="280"
              ></textarea>
            </div>

            <div class="transmit-bottom-bar">
              <div class="transmit-char-counter">
                <span class="transmit-char-label" id="tweet-char-count">280 characters left</span>
                <div class="transmit-char-track">
                  <div class="transmit-char-fill" id="tweet-progress-bar"></div>
                </div>
              </div>

              <button type="button" class="btn-broadcast-signal" id="tweet-publish-btn" ${isAuth ? "" : "disabled"}>
                <span>(•)</span>
                <span>Broadcast signal</span>
              </button>
            </div>
          </div>

          <!-- Signals Feed with Timeline Track -->
          <div class="community-timeline-container" id="tweets-list-container">
            <div style="text-align: center; padding: 40px 0; color: var(--text-muted); font-family: var(--font-mono);">
              <div class="pulse-dot" style="margin: 0 auto 12px;"></div>
              Fetching community transmission signals...
            </div>
          </div>
        </div>

        <!-- Right Column: ON THE AIR Box -->
        <aside class="community-sidebar-card" aria-label="On The Air Summary">
          <div class="vault-summary-header">ON THE AIR</div>
          <div class="vault-summary-divider"></div>

          <div class="vault-summary-huge-num" id="air-summary-num">0</div>
          <div class="vault-summary-subtitle" id="air-summary-sub">signals sent from ${escapeHtml(userHandle)}</div>

          <div class="vault-summary-divider"></div>

          <div class="vault-summary-metric-row">
            <span>Last signal</span>
            <span class="metric-val" id="air-last-signal-time">—</span>
          </div>

          <div class="vault-summary-divider"></div>

          <div class="vault-summary-metric-row">
            <span>Length limit</span>
            <span class="metric-val">280 chars</span>
          </div>
        </aside>
      </div>
    </div>
  `;

  const inputEl = container.querySelector("#tweet-compose-input");
  const charCountEl = container.querySelector("#tweet-char-count");
  const progressBar = container.querySelector("#tweet-progress-bar");
  const publishBtn = container.querySelector("#tweet-publish-btn");
  const listContainer = container.querySelector("#tweets-list-container");

  const airNum = container.querySelector("#air-summary-num");
  const airSub = container.querySelector("#air-summary-sub");
  const airLastTime = container.querySelector("#air-last-signal-time");

  const tabSignal = container.querySelector("#tab-type-signal");
  const tabAnnouncement = container.querySelector("#tab-type-announcement");
  const tabPoll = container.querySelector("#tab-type-poll");

  // Type tabs selection
  [tabSignal, tabAnnouncement, tabPoll].forEach((btn) => {
    btn?.addEventListener("click", () => {
      [tabSignal, tabAnnouncement, tabPoll].forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      if (btn === tabSignal) activeType = "signal";
      if (btn === tabAnnouncement) activeType = "announcement";
      if (btn === tabPoll) activeType = "poll";
    });
  });

  // Character counter & progress bar
  inputEl?.addEventListener("input", () => {
    const len = inputEl.value.length;
    const remaining = 280 - len;
    charCountEl.textContent = `${remaining} characters left`;
    const pct = Math.min(100, (len / 280) * 100);
    progressBar.style.width = `${pct}%`;
  });

  // Publish signal
  publishBtn?.addEventListener("click", async () => {
    const rawContent = inputEl.value.trim();
    if (!rawContent) return;

    publishBtn.disabled = true;
    publishBtn.style.opacity = "0.7";

    try {
      await api.createTweet(rawContent, activeCommunity?._id || null);
      inputEl.value = "";
      charCountEl.textContent = "280 characters left";
      progressBar.style.width = "0%";
      showToast("Signal broadcasted successfully!", "success");
      loadSignals();
    } catch (e) {
      showToast(e.message || "Failed to broadcast signal", "error");
    } finally {
      publishBtn.disabled = false;
      publishBtn.style.opacity = "1";
    }
  });

  async function loadSignals() {
    try {
      // Query community signals (scoped to activeCommunity if set, or global)
      let res;
      if (api.getAllTweets) {
        res = await api.getAllTweets(1, 50, activeCommunity?._id || null);
      } else {
        res = { tweets: [] };
      }

      const tweets = res?.tweets || [];

      // Update ON THE AIR summary stats
      const userTweets = currentUser?._id
        ? tweets.filter((t) => (t.owner?._id || t.owner?.id || t.owner) === currentUser._id)
        : tweets;

      airNum.textContent = userTweets.length;
      if (userTweets.length > 0 && userTweets[0]?.createdAt) {
        airLastTime.textContent = formatTimeAgo(userTweets[0].createdAt);
      } else if (tweets.length > 0 && tweets[0]?.createdAt) {
        airLastTime.textContent = formatTimeAgo(tweets[0].createdAt);
      } else {
        airLastTime.textContent = "—";
      }

      if (tweets.length === 0) {
        listContainer.innerHTML = `
          <div class="comment-empty-tag">STATE — NO SIGNALS BROADCASTED</div>
          <div class="comment-empty-dashed-box" style="margin-left: -12px;">
            <h4 class="comment-empty-title">The airwaves are quiet.</h4>
            <p class="comment-empty-sub">${isAuth ? "Transmit the first signal to the community using the card above." : "Sign in to post signals and connect with fellow creators."}</p>
          </div>
        `;
        return;
      }

      // Render timeline cards with numbering (SIGNAL 02, SIGNAL 01...)
      const totalCount = tweets.length;
      listContainer.innerHTML = `
        <div class="community-timeline-line"></div>
        ${tweets
          .map((tweet, index) => {
            const owner = tweet.owner || {};
            const isOwner = currentUser && (currentUser._id === owner._id || currentUser.id === owner._id);
            const authorInitials = getInitials(owner.fullName || owner.username || "User");
            const signalNum = `SIGNAL ${String(totalCount - index).padStart(2, "0")}`;
            const timeAgo = formatTimeAgo(tweet.createdAt).toUpperCase();
            const isFirst = index === 0;
            const isLiked = Boolean(tweet.isLiked);
            const likesCount = tweet.likesCount || 0;

            return `
              <div class="community-signal-card" data-tweet-id="${tweet._id}">
                <!-- Timeline Square Node -->
                <div class="community-timeline-node ${isFirst ? "active-node" : "hollow-node"}"></div>

                <!-- Signal Header: SIGNAL 02, 1D AGO -->
                <div class="signal-card-header">
                  <span>${signalNum}</span>
                  <span>${timeAgo}</span>
                </div>

                <!-- Signal Body -->
                <div class="signal-card-body">
                  <div class="signal-author-row">
                    <div class="signal-user-identity">
                      <div class="signal-user-avatar">
                        ${
                          owner.avatar
                            ? `<img src="${owner.avatar}" alt="Avatar" />`
                            : `<span>${authorInitials}</span>`
                        }
                      </div>
                      <div>
                        <div class="signal-author-name">${escapeHtml(owner.fullName || owner.username || "Creator")}</div>
                        <div class="signal-author-handle">@${escapeHtml(owner.username || "user")}</div>
                      </div>
                    </div>

                    ${
                      isOwner
                        ? `
                      <div class="signal-actions-wrap">
                        <button type="button" class="signal-action-btn edit-signal-btn" data-id="${tweet._id}">Edit</button>
                        <button type="button" class="signal-action-btn delete-signal-btn" data-id="${tweet._id}">Delete</button>
                      </div>
                    `
                        : ""
                    }
                  </div>

                  <!-- Signal Content -->
                  <div class="signal-message-content" id="signal-text-${tweet._id}">
                    ${escapeHtml(tweet.content)}
                  </div>
                </div>

                <!-- Signal Footer: Like Action -->
                <div class="signal-card-footer">
                  <button type="button" class="signal-like-btn" data-id="${tweet._id}">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="${isLiked ? "var(--tape-orange)" : "none"}" stroke="${isLiked ? "var(--tape-orange)" : "currentColor"}" stroke-width="2.5">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                    <span>Like</span>
                    ${likesCount > 0 ? `<span>(${likesCount})</span>` : ""}
                  </button>
                </div>
              </div>
            `;
          })
          .join("")}
      `;

      // Signal Like toggle
      listContainer.querySelectorAll(".signal-like-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!store.getState().isAuthenticated) {
            showToast("Sign in to like community signals", "info");
            return;
          }
          const tId = btn.getAttribute("data-id");
          try {
            const res = await api.toggleTweetLike(tId);
            showToast(res.isLiked ? "Signal liked!" : "Signal unliked", "info");
            loadSignals();
          } catch (e) {
            showToast(e.message || "Failed to toggle like", "error");
          }
        });
      });

      // Signal Delete
      listContainer.querySelectorAll(".delete-signal-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!confirm("Are you sure you want to delete this signal?")) return;
          const tId = btn.getAttribute("data-id");
          try {
            await api.deleteTweet(tId);
            showToast("Signal deleted", "success");
            loadSignals();
          } catch (e) {
            showToast(e.message || "Failed to delete signal", "error");
          }
        });
      });

      // Signal Edit
      listContainer.querySelectorAll(".edit-signal-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tId = btn.getAttribute("data-id");
          const textEl = listContainer.querySelector(`#signal-text-${tId}`);
          if (!textEl) return;
          const currentText = textEl.textContent.trim();
          const newText = prompt("Edit community signal:", currentText);
          if (newText && newText.trim() !== currentText) {
            api.updateTweet(tId, newText.trim()).then(() => {
              showToast("Signal updated successfully", "success");
              loadSignals();
            }).catch((err) => showToast(err.message, "error"));
          }
        });
      });
    } catch (e) {
      listContainer.innerHTML = `<div class="comment-empty-dashed-box"><p style="color: var(--text-muted); font-family: var(--font-mono);">Failed to retrieve community signals feed.</p></div>`;
    }
  }

  loadSignals();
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
