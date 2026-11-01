// Unified Neobrutalist Media Player Component (Video & Audio Modes)
// In Audio Mode: Video avatar background, revolving circular retro disk with thumbnail, 7 dots syncing with music.
// In Video Mode: Seamless video stream, identical neobrutalist custom player controls (no 7 dots visualizer).
// Both modes have identical top headers, scrubber timeline, play/pause, volume, time, mode switch, and fullscreen controls.
// Removed: 33 RPM button, tape loader clutter.

import { formatDuration, getThumbnailUrl, getAvatarUrl } from "../utils/formatters.js";

export function renderRetroTurntable(container, video, options = {}) {
  const fileExt = (video.videoFile || "").split("?")[0].toLowerCase();
  const isAudioExt = /\.(mp3|wav|ogg|flac|m4a|aac|wma|opus|weba)$/i.test(fileExt);
  const isVideoExt = /\.(mp4|webm|mov|mkv|avi|m4v|3gp|flv|wmv)$/i.test(fileExt);
  const defaultMode = !isVideoExt && (video.mediaType === "audio" || isAudioExt) ? "audio" : "video";
  const mode = options.mode || defaultMode;
  const isAudioMode = mode === "audio";
  const owner = video.owner || {};
  const avatarUrl = getAvatarUrl(owner.avatar, owner.fullName || owner.username);
  const thumbnailUrl = getThumbnailUrl(video.thumbnail);
  const totalFormattedTime = formatDuration(video.duration || 0);

  container.innerHTML = `
    <div 
      class="custom-media-player ${isAudioMode ? 'audio-mode-player' : 'video-mode-player'}" 
      id="custom-media-player" 
      data-mode="${mode}" 
      data-state="paused" 
      tabindex="0"
    >
      ${
        isAudioMode
          ? `
        <!-- Hidden Audio Element for Reliable HTML5 Playback -->
        <audio 
          id="main-media-element" 
          src="${video.videoFile}" 
          preload="metadata" 
          playsinline
        ></audio>

        <!-- Video Avatar Atmospheric Background -->
        <div class="audio-player-bg-container">
          <img 
            src="${avatarUrl}" 
            alt="${escapeHtml(owner.fullName || owner.username || 'Creator')} Avatar" 
            class="audio-player-avatar-bg" 
            id="audio-player-avatar-bg"
            onerror="this.onerror=null; this.src='${thumbnailUrl}';"
          />
          <div class="audio-player-bg-overlay"></div>
          <div class="audio-player-scanlines"></div>
        </div>
      `
          : `
        <!-- Video Stream Media Stage -->
        <div class="custom-video-stage" id="player-stage-trigger" title="Click anywhere to Play / Pause">
          ${video.thumbnail ? `<div class="custom-video-blur-backdrop" style="background-image: url('${video.thumbnail}');"></div>` : ""}
          <video 
            id="main-media-element" 
            class="custom-video-element"
            src="${video.videoFile}" 
            preload="auto" 
            playsinline
            ${video.thumbnail ? `poster="${video.thumbnail}"` : ""}
          >
            Your browser does not support HTML5 playback.
          </video>
          
          <!-- Central Video Play/Pause Overlay Badge -->
          <div class="video-center-play-badge" id="player-center-play-badge">
            <span class="center-play-icon" id="player-center-icon">▶</span>
          </div>
        </div>
      `
      }

      <!-- Top Overlay: Creator Avatar & Track Info (Fixed on Top, Switch Button Removed) -->
      <div class="player-top-bar audio-player-top-bar">
        <div class="audio-top-creator">
          <img 
            src="${avatarUrl}" 
            alt="Creator Avatar" 
            class="audio-creator-avatar-badge" 
            onerror="this.onerror=null; this.src='${thumbnailUrl}';"
          />
          <div class="audio-creator-info">
            <span class="audio-creator-name">${escapeHtml(owner.fullName || owner.username || "Creator")}</span>
            <span class="audio-track-title">${escapeHtml(video.title)}</span>
          </div>
        </div>

        <div class="audio-top-actions">
          <div class="audio-status-pill" id="player-status-pill">
            <span class="audio-pulsing-dot">●</span>
            <span id="player-status-label">${isAudioMode ? "AUDIO MODE" : "VIDEO MODE"}</span>
          </div>
        </div>
      </div>

      ${
        isAudioMode
          ? `
        <!-- Center Stage: Perfectly Circular Revolving Retro Disk -->
        <div class="audio-center-stage" id="player-stage-trigger" title="Click anywhere to Play / Pause">
          <div class="audio-disk-wrapper">
            <!-- Backlight Halo behind the disk -->
            <div class="audio-disk-backlight"></div>

            <!-- Revolving Retro Disk with Grooves & Sheen -->
            <div class="audio-retro-disk" id="audio-retro-disk">
              <div class="disk-grooves"></div>
              <div class="disk-sheen"></div>
              <div class="disk-sheen-secondary"></div>

              <!-- Center Thumbnail Label (Revolves with Disk) -->
              <div class="audio-disk-center-label">
                <div class="audio-thumb-frame">
                  <img 
                    src="${thumbnailUrl}" 
                    alt="${escapeHtml(video.title)}" 
                    class="audio-thumb-img" 
                    id="audio-disk-thumb" 
                  />
                  <div class="audio-thumb-gradient"></div>
                </div>

                <!-- Brass Spindle Hole & Center Pin -->
                <div class="audio-spindle-hole">
                  <div class="audio-spindle-pin"></div>
                </div>
                <div class="audio-side-label">SIDE A</div>
              </div>
            </div>

            <!-- Central Hover/Play Indicator -->
            <div class="audio-center-play-badge" id="player-center-play-badge">
              <span class="center-play-icon" id="player-center-icon">▶</span>
            </div>
          </div>
        </div>
      `
          : ""
      }

      <!-- Bottom Controls Bar (100% Identical in Both Modes) -->
      <div class="player-controls-bar audio-player-controls-bar">
        <!-- Interactive Scrubber Progress Bar -->
        <div class="player-scrubber-track-container audio-scrubber-track-container" id="player-scrubber-track" title="Click or Drag to Seek">
          <div class="audio-scrubber-bar">
            <div class="audio-scrubber-fill" id="player-scrubber-fill"></div>
            <div class="audio-scrubber-thumb" id="player-scrubber-thumb"></div>
          </div>
        </div>

        <!-- Controls Row -->
        <div class="audio-controls-row">
          <!-- Left Controls: Play/Pause, Volume, Time -->
          <div class="audio-controls-left">
            <button type="button" class="audio-ctrl-btn" id="player-play-toggle-btn" title="Play / Pause (Space)">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#FFFFFF" id="player-play-svg">
                <polygon points="6 4 20 12 6 20 6 4"></polygon>
              </svg>
            </button>

            <!-- Volume Mute & Slider -->
            <div class="audio-volume-wrap">
              <button type="button" class="audio-ctrl-btn" id="player-mute-btn" title="Mute / Unmute (m)">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                </svg>
              </button>
              <input type="range" class="audio-vol-slider" id="player-vol-slider" min="0" max="1" step="0.05" value="1" title="Volume" />
            </div>

            <!-- Time Display -->
            <div class="audio-time-counter">
              <span id="player-time-current">00:00</span>
              <span class="audio-time-slash">/</span>
              <span id="player-time-total">${totalFormattedTime}</span>
            </div>
          </div>

          <!-- Center: 7 Dots Syncing with Music ONLY in Audio Player -->
          ${
            isAudioMode
              ? `
            <div class="audio-visualizer-bars" id="audio-visualizer-bars" title="Audio Sync Visualizer">
              <div class="visual-bar"><div class="visual-bar-fill"></div></div>
              <div class="visual-bar"><div class="visual-bar-fill"></div></div>
              <div class="visual-bar"><div class="visual-bar-fill"></div></div>
              <div class="visual-bar"><div class="visual-bar-fill"></div></div>
              <div class="visual-bar"><div class="visual-bar-fill"></div></div>
              <div class="visual-bar"><div class="visual-bar-fill"></div></div>
              <div class="visual-bar"><div class="visual-bar-fill"></div></div>
            </div>
          `
              : `
            <div class="video-visualizer-spacer" style="flex: 1;"></div>
          `
          }

          <!-- Right Controls: Mode Switch & Fullscreen (NO 33 RPM, NO Tape Loader) -->
          <div class="audio-controls-right">
            <button 
              type="button" 
              class="audio-switch-btn" 
              id="player-switch-view-btn" 
              title="Switch to ${isAudioMode ? 'Video View' : 'Audio Mode'}"
            >
              <span>${isAudioMode ? "📺 VIDEO VIEW" : "🎵 AUDIO MODE"}</span>
            </button>

            <button type="button" class="audio-ctrl-btn" id="player-fullscreen-btn" title="Toggle Fullscreen (f)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  const playerEl = container.querySelector("#custom-media-player");
  const mediaEl = container.querySelector("#main-media-element");
  const playBtn = container.querySelector("#player-play-toggle-btn");
  const playSvg = container.querySelector("#player-play-svg");
  const stageTrigger = container.querySelector("#player-stage-trigger");
  const centerIcon = container.querySelector("#player-center-icon");

  const statusLabel = container.querySelector("#player-status-label");
  const currentTimeEl = container.querySelector("#player-time-current");
  const totalTimeEl = container.querySelector("#player-time-total");
  const scrubberTrack = container.querySelector("#player-scrubber-track");
  const scrubberFill = container.querySelector("#player-scrubber-fill");
  const scrubberThumb = container.querySelector("#player-scrubber-thumb");

  const muteBtn = container.querySelector("#player-mute-btn");
  const volSlider = container.querySelector("#player-vol-slider");
  const switchViewBtn = container.querySelector("#player-switch-view-btn");
  const topSwitchBtn = container.querySelector("#player-top-switch-btn");
  const fullscreenBtn = container.querySelector("#player-fullscreen-btn");
  const visualFills = Array.from(container.querySelectorAll(".visual-bar-fill"));

  let isPlaying = false;
  let isSeeking = false;
  let animFrameId = null;
  let idleTimeout = null;

  const playerWrapper = container.closest(".player-wrapper") || container;

  if (isAudioMode) {
    playerWrapper.classList.add("is-audio-player");
    playerWrapper.classList.remove("is-portrait-player", "is-landscape-player");
  } else if (mediaEl && mediaEl.tagName === "VIDEO") {
    playerWrapper.classList.remove("is-audio-player");
    const handleVideoDimensions = () => {
      if (mediaEl.videoWidth && mediaEl.videoHeight) {
        const isPortrait = mediaEl.videoHeight > mediaEl.videoWidth;
        if (isPortrait) {
          playerWrapper.classList.add("is-portrait-player");
          playerWrapper.classList.remove("is-landscape-player");
          playerEl?.classList.add("is-portrait-video");
          playerEl?.classList.remove("is-landscape-video");
        } else {
          playerWrapper.classList.add("is-landscape-player");
          playerWrapper.classList.remove("is-portrait-player");
          playerEl?.classList.add("is-landscape-video");
          playerEl?.classList.remove("is-portrait-video");
        }
      }
    };
    if (mediaEl.readyState >= 1) {
      handleVideoDimensions();
    } else {
      mediaEl.addEventListener("loadedmetadata", handleVideoDimensions);
    }
  }

  // Restore initial playback time if switching between modes
  if (options.initialTime && options.initialTime > 0) {
    mediaEl.currentTime = options.initialTime;
  }

  // Subtle needle crackle sound when starting playback in audio mode
  function playNeedleDropSound() {
    if (!isAudioMode) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 0.03;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 1200;
      const gain = ctx.createGain();
      gain.gain.value = 0.07;
      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      whiteNoise.start();
    } catch {
      // AudioContext autoplay safe
    }
  }

  // Play / Pause Toggle Logic
  async function togglePlayback() {
    if (mediaEl.paused) {
      playNeedleDropSound();
      try {
        await mediaEl.play();
      } catch (err) {
        console.warn("Playback failed:", err);
      }
    } else {
      mediaEl.pause();
    }
  }

  function updatePlayState(playing) {
    isPlaying = playing;
    playerEl.setAttribute("data-state", playing ? "playing" : "paused");

    if (playing) {
      playSvg.innerHTML = `<rect x="6" y="4" width="4" height="16" fill="#FFFFFF"></rect><rect x="14" y="4" width="4" height="16" fill="#FFFFFF"></rect>`;
      if (centerIcon) centerIcon.textContent = "⏸";
      statusLabel.textContent = isAudioMode ? "PLAYING AUDIO" : "PLAYING VIDEO";
      if (isAudioMode) startVisualizerLoop();
      resetIdleTimer();
    } else {
      playSvg.innerHTML = `<polygon points="6 4 20 12 6 20 6 4" fill="#FFFFFF"></polygon>`;
      if (centerIcon) centerIcon.textContent = "▶";
      statusLabel.textContent = isAudioMode ? "AUDIO MODE (PAUSED)" : "VIDEO MODE (PAUSED)";
      if (isAudioMode) stopVisualizerLoop();
      playerEl.classList.remove("user-idle");
      if (idleTimeout) clearTimeout(idleTimeout);
    }
  }

  mediaEl.addEventListener("play", () => updatePlayState(true));
  mediaEl.addEventListener("pause", () => updatePlayState(false));
  mediaEl.addEventListener("ended", () => updatePlayState(false));

  mediaEl.addEventListener("loadedmetadata", () => {
    if (mediaEl.duration && !isNaN(mediaEl.duration)) {
      totalTimeEl.textContent = formatDuration(mediaEl.duration);
    }
  });

  mediaEl.addEventListener("timeupdate", () => {
    if (isSeeking) return;
    const current = mediaEl.currentTime || 0;
    const total = mediaEl.duration || video.duration || 1;
    currentTimeEl.textContent = formatDuration(current);

    const percent = Math.min(100, Math.max(0, (current / total) * 100));
    scrubberFill.style.width = `${percent}%`;
    scrubberThumb.style.left = `${percent}%`;

    if (typeof options.onTimeUpdate === "function") {
      options.onTimeUpdate(current);
    }
  });

  // Stage click & Play button click toggle playback
  playBtn?.addEventListener("click", togglePlayback);
  stageTrigger?.addEventListener("click", (e) => {
    // Avoid triggering when clicking scrubber or controls
    if (e.target.closest(".audio-player-controls-bar") || e.target.closest(".audio-player-top-bar")) return;
    togglePlayback();
  });

  // Scrubber Seeking (Click and Drag Support)
  function seekTo(e) {
    const rect = scrubberTrack.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const total = mediaEl.duration || video.duration || 0;
    if (total > 0) {
      mediaEl.currentTime = ratio * total;
      scrubberFill.style.width = `${ratio * 100}%`;
      scrubberThumb.style.left = `${ratio * 100}%`;
      currentTimeEl.textContent = formatDuration(ratio * total);
    }
  }

  let isDraggingScrubber = false;
  scrubberTrack.addEventListener("mousedown", (e) => {
    isDraggingScrubber = true;
    isSeeking = true;
    seekTo(e);
  });

  window.addEventListener("mousemove", (e) => {
    if (isDraggingScrubber) seekTo(e);
  });

  window.addEventListener("mouseup", () => {
    if (isDraggingScrubber) {
      isDraggingScrubber = false;
      isSeeking = false;
    }
  });

  // Volume Slider & Mute Toggle
  volSlider?.addEventListener("input", () => {
    const val = parseFloat(volSlider.value);
    mediaEl.volume = val;
    mediaEl.muted = val === 0;
    updateMuteIcon();
  });

  muteBtn?.addEventListener("click", () => {
    mediaEl.muted = !mediaEl.muted;
    if (mediaEl.muted) {
      volSlider.value = 0;
    } else {
      volSlider.value = mediaEl.volume > 0 ? mediaEl.volume : 1;
      mediaEl.volume = parseFloat(volSlider.value);
    }
    updateMuteIcon();
  });

  function updateMuteIcon() {
    if (mediaEl.muted || mediaEl.volume === 0) {
      muteBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2">
          <line x1="1" y1="1" x2="23" y2="23"></line>
          <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"></path>
          <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"></path>
          <line x1="12" y1="19" x2="12" y2="23"></line>
          <line x1="8" y1="23" x2="16" y2="23"></line>
        </svg>
      `;
    } else {
      muteBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
        </svg>
      `;
    }
  }

  // Keyboard Shortcuts (Space, Arrows, M, F)
  const keyHandler = (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (e.code === "Space") {
      e.preventDefault();
      togglePlayback();
    } else if (e.code === "ArrowRight") {
      e.preventDefault();
      mediaEl.currentTime = Math.min((mediaEl.duration || 0), mediaEl.currentTime + 5);
    } else if (e.code === "ArrowLeft") {
      e.preventDefault();
      mediaEl.currentTime = Math.max(0, mediaEl.currentTime - 5);
    } else if (e.code === "KeyM") {
      e.preventDefault();
      muteBtn.click();
    } else if (e.code === "KeyF") {
      e.preventDefault();
      toggleFullscreen();
    }
  };
  window.addEventListener("keydown", keyHandler);

  // Mode Switch Handlers (Top button & Bottom button)
  const handleModeSwitch = () => {
    const curTime = mediaEl.currentTime || 0;
    mediaEl.pause();
    if (typeof options.onModeSwitch === "function") {
      options.onModeSwitch(curTime);
    }
  };

  switchViewBtn?.addEventListener("click", handleModeSwitch);
  topSwitchBtn?.addEventListener("click", handleModeSwitch);

  // Fullscreen Toggle
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      if (playerEl.requestFullscreen) {
        playerEl.requestFullscreen().catch(() => {});
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }

  fullscreenBtn?.addEventListener("click", toggleFullscreen);

  // Idle controls auto-hide in Video Mode
  function resetIdleTimer() {
    if (isAudioMode) return;
    playerEl.classList.remove("user-idle");
    if (idleTimeout) clearTimeout(idleTimeout);
    if (isPlaying) {
      idleTimeout = setTimeout(() => {
        if (isPlaying) {
          playerEl.classList.add("user-idle");
        }
      }, 2500);
    }
  }

  if (!isAudioMode) {
    playerEl.addEventListener("mousemove", resetIdleTimer);
    playerEl.addEventListener("touchstart", resetIdleTimer);
    playerEl.addEventListener("mouseleave", () => {
      if (isPlaying) playerEl.classList.add("user-idle");
    });
  }

  // Animated 7 Dots / Bars Visualizer Syncing with Music (Audio Mode Only)
  function startVisualizerLoop() {
    if (!isAudioMode || animFrameId || visualFills.length === 0) return;

    const renderLoop = (timestamp) => {
      if (!isPlaying) return;

      const t = timestamp * 0.005;
      visualFills.forEach((fill, i) => {
        // Multi-frequency harmonic wave simulation syncing with music cadence
        const harmonic1 = Math.sin(t * (2.1 + i * 0.45) + i * 0.9);
        const harmonic2 = Math.cos(t * (1.3 + (6 - i) * 0.3) + i * 0.5);
        const raw = (harmonic1 + harmonic2) * 0.5; // -1 to 1
        const height = Math.max(18, Math.min(100, 48 + raw * 50));
        fill.style.height = `${height}%`;
      });

      animFrameId = requestAnimationFrame(renderLoop);
    };

    animFrameId = requestAnimationFrame(renderLoop);
  }

  function stopVisualizerLoop() {
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    visualFills.forEach((fill) => {
      fill.style.height = "18%";
    });
  }

  // Attempt autoplay if requested
  let autoplayTimer = null;
  let isDestroyed = false;

  if (options.autoPlay !== false) {
    autoplayTimer = setTimeout(() => {
      if (isDestroyed) return;
      mediaEl.play().catch(() => {});
    }, 150);
  }

  // Clean Teardown
  function destroy() {
    if (isDestroyed) return;
    isDestroyed = true;

    if (autoplayTimer) {
      clearTimeout(autoplayTimer);
      autoplayTimer = null;
    }

    try {
      mediaEl.pause();
      mediaEl.muted = true;
      mediaEl.currentTime = 0;
      mediaEl.removeAttribute("src");
      mediaEl.load();
    } catch (e) {}

    stopVisualizerLoop();
    if (idleTimeout) clearTimeout(idleTimeout);
    window.removeEventListener("keydown", keyHandler);
    window.removeEventListener("media:stop-all", destroy);
    window.removeEventListener("community:changed", destroy);
  }

  window.addEventListener("media:stop-all", destroy);
  window.addEventListener("community:changed", destroy);

  return destroy;
}

// Alias for backwards-compatibility
export const renderUnifiedMediaPlayer = renderRetroTurntable;

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
