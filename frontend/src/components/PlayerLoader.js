// Player Loader Component matching Tape Archive Specification
// Spec: Reels spin 1.2s linear • bar sweeps 1.6s • reduced motion: reels stop, bar holds still
// Features: Spinning reels, sweeping segmented bar, audio thumbnail on the blank black area,
// and Buffering Mid-Play / Jammed states.

import { formatDuration, getThumbnailUrl } from "../utils/formatters.js";

export function renderPlayerLoader(container, {
  title = "Untitled Track",
  duration = 0,
  thumbnail = "",
  tapeNumber = "01",
  isAudio = false,
  state = "loading", // "loading" | "buffering" | "jammed"
  onRetry = null,
} = {}) {
  const formattedDur = formatDuration(duration);
  const thumbUrl = getThumbnailUrl(thumbnail);

  container.innerHTML = `
    <div class="tape-player-loader" id="tape-player-loader" data-loader-state="${state}">
      <!-- Atmospheric Backdrop Thumbnail on the Blank Black Area -->
      ${
        thumbUrl
          ? `
        <div class="loader-backdrop-thumb">
          <img src="${thumbUrl}" alt="Audio Artwork Backdrop" />
          <div class="loader-backdrop-overlay"></div>
        </div>
      `
          : `
        <div class="loader-backdrop-stripes"></div>
      `
      }

      <!-- Top Status Header Bar -->
      <div class="loader-top-bar">
        <span class="loader-tape-serial">${isAudio ? "TRACK" : "TAPE"} ${tapeNumber} · ${formattedDur}</span>
        <div class="loader-buffering-tag">
          <span class="buffering-box-dot">■</span>
          <span>BUFFERING</span>
        </div>
      </div>

      <!-- Center Stage Area -->
      <div class="loader-center-stage">
        ${
          state === "jammed"
            ? `
          <!-- STATE 03 - TAPE JAMMED -->
          <div class="loader-jammed-box">
            <h2 class="jammed-title">TAPE JAMMED</h2>
            <p class="jammed-subtitle">This media could not be loaded.</p>
            <button type="button" class="btn-jammed-retry" id="loader-retry-btn">Retry</button>
          </div>
        `
            : state === "buffering"
            ? `
          <!-- STATE 02 - BUFFERING MID-PLAY -->
          <div class="loader-midplay-buffering">
            <div class="loader-single-reel">
              <div class="reel-spokes-cross"></div>
              <div class="reel-center-hub"></div>
              <div class="reel-indicator-dot"></div>
            </div>
            <div class="loader-buffering-text">BUFFERING...</div>
          </div>
        `
            : `
          <!-- STATE 01 - LOADING THE TAPE (DEFAULT AS PER SPEC) -->
          <div class="loader-stage-column">
            <div class="loader-cards-row">
              <!-- Audio Artwork Card in the Blank Black Area -->
              ${
                thumbUrl
                  ? `
                <div class="loader-audio-thumb-card" title="Audio Thumbnail">
                  <div class="loader-thumb-header">
                    <span class="thumb-header-dot">●</span>
                    <span>${isAudio ? "AUDIO THUMBNAIL" : "MEDIA ART"}</span>
                  </div>
                  <div class="loader-thumb-frame">
                    <img src="${thumbUrl}" alt="${escapeHtml(title)}" class="loader-thumb-img" />
                  </div>
                </div>
              `
                  : ""
              }

              <!-- Center Cassette Tape Card (Tape Archive Specification) -->
              <div class="loader-cassette-card">
                <!-- Orange Header Box: SIDE A & Title -->
                <div class="loader-cassette-header">
                  <span class="cassette-side-tag">SIDE A</span>
                  <div class="cassette-title-text">${escapeHtml(title || "RETROTAPE ARCHIVE")}</div>
                </div>

                <!-- White Cassette Window with Two Spinning Reels (1.2s linear) -->
                <div class="loader-cassette-window">
                  <!-- Left Spinning Reel -->
                  <div class="loader-tape-reel left-reel">
                    <div class="reel-spokes-cross"></div>
                    <div class="reel-center-hub"></div>
                    <div class="reel-indicator-dot"></div>
                  </div>

                  <!-- Cassette Bridge Tape Window -->
                  <div class="loader-cassette-bridge">
                    <div class="bridge-tape-ribbon"></div>
                    <div class="bridge-guide-marks"></div>
                  </div>

                  <!-- Right Spinning Reel -->
                  <div class="loader-tape-reel right-reel">
                    <div class="reel-spokes-cross"></div>
                    <div class="reel-center-hub"></div>
                    <div class="reel-indicator-dot"></div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Segmented Sweeping Progress Bar (Sweeps 1.6s) -->
            <div class="loader-progress-group">
              <div class="loader-segmented-bar-track">
                <div class="loader-bar-sweep">
                  <span class="bar-seg"></span>
                  <span class="bar-seg"></span>
                  <span class="bar-seg"></span>
                  <span class="bar-seg"></span>
                  <span class="bar-seg"></span>
                  <span class="bar-seg"></span>
                  <span class="bar-seg"></span>
                  <span class="bar-seg"></span>
                  <span class="bar-seg"></span>
                  <span class="bar-seg"></span>
                </div>
              </div>
              <div class="loader-loading-label">LOADING ${isAudio ? "AUDIO" : "TAPE"}...</div>
            </div>
          </div>
        `
        }
      </div>

      <!-- Bottom Player Control Preview Bar -->
      <div class="loader-bottom-bar">
        <div class="loader-play-box">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="#666">
            <polygon points="6 4 20 12 6 20 6 4"></polygon>
          </svg>
        </div>
        <div class="loader-scrubber-line"></div>
        <div class="loader-time-label">0:00 / ${formattedDur}</div>
      </div>
    </div>
  `;

  if (state === "jammed" && onRetry) {
    container.querySelector("#loader-retry-btn")?.addEventListener("click", onRetry);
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
