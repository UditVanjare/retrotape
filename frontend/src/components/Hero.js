// Hero Component - Styled with Reference Image Dark Forest Emerald + Neon Lime Theme

import { store } from "../state/store.js";

export function renderHero(container) {
  container.innerHTML = `
    <section class="hero-section">
      <div class="hero-glow-bg"></div>
      <div class="container hero-grid">
        <!-- Left Hero Content -->
        <div>
          <div class="hero-eyebrow">
            <span class="pulse-dot"></span>
            <span>NEXT-GEN STREAMING &amp; COMMUNITY PLATFORM</span>
          </div>

          <h1 class="hero-title">
            UNLEASH THE <br />
            FUTURE OF <span class="highlight">STREAMING</span>
          </h1>

          <p class="hero-subtitle">
            Experience ultra-low-latency video playback, Twitter-style community feeds, 
            creator analytics, and customized playlists—engineered on Node.js, Express 5, and Cloudinary.
          </p>

          <div class="hero-actions">
            <button class="btn btn-primary btn-lg" id="hero-explore-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
              <span>Explore Content</span>
            </button>
            <button class="btn btn-secondary btn-lg" id="hero-upload-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="17 8 12 3 7 8"></polyline>
                <line x1="12" y1="3" x2="12" y2="15"></line>
              </svg>
              <span>Creator Studio</span>
            </button>
          </div>
        </div>

        <!-- Right Featured Card Showcase -->
        <div class="hero-card-showcase">
          <div class="featured-glass-card">
            <div class="card-top-tag">
              <span class="pill-tag">TRENDING NOW</span>
              <span style="font-size: 0.8rem; font-family: var(--font-mono); color: var(--neon-lime);">HD 4K 60FPS</span>
            </div>

            <div class="featured-media-frame" id="hero-featured-video-trigger" style="cursor: pointer;">
              <img src="https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80" alt="Featured stream thumbnail" />
              <div class="floating-play-pill">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 3 19 12 5 21 5 3"></polygon>
                </svg>
              </div>
            </div>

            <div style="margin-top: 18px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px;">
                <h3 style="font-size: 1.15rem; font-weight: 800; color: #fff;">Cyberpunk Cityscape &amp; Synthwave Beats</h3>
              </div>
              <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 12px;">
                Direct streaming via Cloudinary high-bandwidth infrastructure.
              </p>
              <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.8rem; color: var(--text-muted); font-family: var(--font-mono);">
                <span>By @CyberStream</span>
                <span style="color: var(--neon-jade);">● 45.2K Watching</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Stat Counter Ticker Banner (Slash Separator Style from image) -->
      <div class="container">
        <div class="stat-ticker-banner">
          <div class="stat-item">
            <span class="stat-number">55K+</span>
            <span class="stat-label">Active Users</span>
          </div>
          <span class="stat-divider">/</span>

          <div class="stat-item">
            <span class="stat-number">47K+</span>
            <span class="stat-label">Streams Published</span>
          </div>
          <span class="stat-divider">/</span>

          <div class="stat-item">
            <span class="stat-number">42K+</span>
            <span class="stat-label">Creators Online</span>
          </div>
          <span class="stat-divider">/</span>

          <div class="stat-item">
            <span class="stat-number">99.9%</span>
            <span class="stat-label">System Uptime</span>
          </div>
        </div>
      </div>
    </section>
  `;

  // Event handlers
  container.querySelector("#hero-explore-btn")?.addEventListener("click", () => {
    store.setView("explore");
  });

  container.querySelector("#hero-upload-btn")?.addEventListener("click", () => {
    if (store.getState().isAuthenticated) {
      store.setView("dashboard");
    } else {
      window.dispatchEvent(new CustomEvent("modal:open-auth", { detail: { mode: "login" } }));
    }
  });

  container.querySelector("#hero-featured-video-trigger")?.addEventListener("click", () => {
    store.setView("explore");
  });
}
