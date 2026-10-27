// Subscriptions View Component
// Brutalist Channel Network / Followed Creators

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { getAvatarUrl, formatViews } from "../utils/formatters.js";
import { showToast } from "../utils/toast.js";

export async function renderSubscriptionsView(container) {
  const isAuth = store.getState().isAuthenticated;
  const user = store.getState().currentUser;

  if (!isAuth) {
    container.innerHTML = `
      <div class="library-page-container">
        <div class="library-header-section">
          <div class="library-vault-tag">
            <span class="vault-orange-box"></span>
            <span>CHANNEL NETWORK</span>
          </div>
          <h1 class="library-hero-title">
            SUBSCRIBED<br />CHANNELS
          </h1>
        </div>

        <div class="library-main-card">
          <div class="library-card-topbar">
            <span class="library-card-tape-count">NETWORK ARCHIVE — 0 CHANNELS</span>
          </div>
          <div class="library-empty-box">
            <div class="empty-tape-artwork" style="margin: 0 auto 16px;">
              <img src="/retro-empty-tape.svg" alt="Empty Subscriptions" />
            </div>
            <h3 class="library-empty-title">Sign in to View Subscribed Channels</h3>
            <p class="library-empty-desc">Follow your favorite video creators and keep track of all transmissions in your personal network.</p>
            <button class="lib-action-btn lib-btn-orange" id="subs-auth-btn">Sign In to Account</button>
          </div>
        </div>
      </div>
    `;

    container.querySelector("#subs-auth-btn")?.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
    });
    return;
  }

  container.innerHTML = `
    <div class="library-page-container">
      <!-- Header -->
      <div class="library-header-section">
        <div class="library-vault-tag">
          <span class="vault-orange-box"></span>
          <span>CHANNEL NETWORK</span>
        </div>
        <h1 class="library-hero-title">
          SUBSCRIBED<br />CHANNELS
        </h1>
      </div>

      <!-- Main Layout -->
      <div class="library-content-columns">
        <!-- Main Channels Card -->
        <div class="library-main-card" style="flex: 1;">
          <div class="library-card-topbar">
            <span class="library-card-tape-count" id="subs-count-label">LOADING NETWORK ARCHIVE...</span>
            <button class="lib-topbar-btn" id="subs-browse-creators-btn">Browse Creators</button>
          </div>

          <div id="subs-content-area">
            <div style="padding: 60px; text-align: center;">
              <div class="pulse-dot" style="margin: 0 auto;"></div>
            </div>
          </div>
        </div>

        <!-- Sidebar / Network Summary -->
        <aside class="library-summary-card">
          <div class="vault-summary-header">NETWORK SUMMARY</div>
          <div class="vault-summary-divider"></div>

          <div class="vault-summary-huge-num" id="subs-summary-count">0</div>
          <div class="vault-summary-subtitle">channels in your network</div>

          <div class="vault-summary-divider"></div>

          <div class="vault-summary-metric-row">
            <span>Network status</span>
            <span class="metric-val" style="color: #4ade80;">SYNCHRONIZED</span>
          </div>

          <div class="vault-summary-divider"></div>

          <div class="vault-summary-metric-row">
            <span>Profile ID</span>
            <span class="metric-val">@${escapeHtml(user?.username || "user")}</span>
          </div>
        </aside>
      </div>
    </div>
  `;

  const contentArea = container.querySelector("#subs-content-area");
  const countLabel = container.querySelector("#subs-count-label");
  const summaryCount = container.querySelector("#subs-summary-count");
  const browseBtn = container.querySelector("#subs-browse-creators-btn");

  browseBtn?.addEventListener("click", () => {
    store.setView("explore");
  });

  async function loadSubscriptions() {
    try {
      const res = await api.getSubscribedChannels(user._id, 1, 100);
      const channels = res?.channels || [];

      countLabel.textContent = `SUBSCRIBED CHANNELS — ${channels.length} ${channels.length === 1 ? "CREATOR" : "CREATORS"}`;
      summaryCount.textContent = channels.length;

      if (channels.length === 0) {
        contentArea.innerHTML = `
          <div class="library-empty-box">
            <div class="empty-tape-artwork" style="margin: 0 auto 16px;">
              <img src="/retro-empty-tape.svg" alt="Empty Subscriptions" />
            </div>
            <h3 class="library-empty-title">No Subscribed Channels</h3>
            <p class="library-empty-desc">You are not subscribed to any channels yet. Follow creators to stay tuned to their latest streams and tape releases.</p>
            <button class="lib-action-btn lib-btn-orange" id="subs-empty-explore-btn">Discover Creators</button>
          </div>
        `;
        contentArea.querySelector("#subs-empty-explore-btn")?.addEventListener("click", () => {
          store.setView("explore");
        });
        return;
      }

      contentArea.innerHTML = `
        <div class="subscriptions-list">
          ${channels
            .map(
              (ch, idx) => `
            <div class="library-item-row" data-channel-id="${ch._id}" data-channel-username="${ch.username}">
              <div class="library-item-index">${String(idx + 1).padStart(2, "0")}</div>
              
              <div class="subs-avatar-box">
                <img 
                  src="${getAvatarUrl(ch.avatar, ch.fullName || ch.username)}" 
                  alt="${escapeHtml(ch.fullName || ch.username)}"
                  class="subs-avatar-img"
                />
              </div>

              <div class="library-item-details">
                <h4 class="library-item-title channel-click-target" data-username="${ch.username}">
                  ${escapeHtml(ch.fullName || ch.username)}
                </h4>
                <div class="library-item-channel">@${escapeHtml(ch.username)}</div>
                <div class="library-item-views">
                  <span>${formatViews(ch.subscribersCount || ch.subscriberCount || 0)} subscribers</span>
                </div>
              </div>

              <div class="library-item-actions">
                <button class="lib-action-btn lib-btn-orange view-channel-btn" data-username="${ch.username}">
                  View Channel
                </button>
                <button class="lib-action-btn lib-btn-white unsub-channel-btn" data-channel-id="${ch._id}" data-channel-name="${escapeHtml(ch.fullName || ch.username)}">
                  Unsubscribe
                </button>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      `;

      // Event listeners for view channel
      contentArea.querySelectorAll(".view-channel-btn, .channel-click-target").forEach((el) => {
        el.addEventListener("click", () => {
          const uName = el.getAttribute("data-username");
          if (uName) store.setView("channel", { username: uName });
        });
      });

      // Event listeners for unsubscribe
      contentArea.querySelectorAll(".unsub-channel-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const chId = btn.getAttribute("data-channel-id");
          const chName = btn.getAttribute("data-channel-name");
          if (!chId) return;

          btn.textContent = "Processing...";
          btn.disabled = true;

          try {
            await api.toggleSubscription(chId);
            showToast(`Unsubscribed from ${chName}`, "info");
            loadSubscriptions();
          } catch (err) {
            showToast(err.message || "Failed to unsubscribe", "error");
            btn.textContent = "Unsubscribe";
            btn.disabled = false;
          }
        });
      });
    } catch (e) {
      contentArea.innerHTML = `
        <div style="padding: 40px; text-align: center; color: var(--text-muted); font-family: var(--font-mono);">
          Failed to load subscribed channels. Please try again.
        </div>
      `;
    }
  }

  loadSubscriptions();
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
