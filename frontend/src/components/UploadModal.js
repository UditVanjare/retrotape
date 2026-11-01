// Video & Song Upload Modal Component
// Supports publishing Video Tapes and Audio Songs with Custom Thumbnails

import { api } from "../api/client.js";
import { store } from "../state/store.js";
import { showToast } from "../utils/toast.js";

export function initUploadModal() {
  const modalEl = document.createElement("div");
  modalEl.className = "modal-overlay";
  modalEl.id = "upload-video-modal";

  modalEl.innerHTML = `
    <div class="modal-dialog">
      <div class="modal-header">
        <h3 class="modal-title" id="upload-modal-title">
          <span style="color: var(--tape-orange);">⚡</span> Publish to Physical Shelf
        </h3>
        <button class="modal-close-btn" id="upload-modal-close">&times;</button>
      </div>

      <div class="modal-body">
        <!-- Media Format Mode Switcher (Video Tape vs Song Audio vs Post) -->
        <div class="upload-type-selector">
          <button type="button" class="upload-type-btn active" id="type-select-video" data-type="video">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="23 7 16 12 23 17 23 7"></polygon>
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
            </svg>
            <span>VIDEO TAPE</span>
          </button>
          <button type="button" class="upload-type-btn" id="type-select-audio" data-type="audio">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <circle cx="12" cy="12" r="3"></circle>
              <line x1="12" y1="2" x2="12" y2="4"></line>
            </svg>
            <span>SONG / AUDIO</span>
          </button>
          <button type="button" class="upload-type-btn" id="type-select-post" data-type="post">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <circle cx="8.5" cy="8.5" r="1.5"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
            <span>POST</span>
          </button>
        </div>

        <!-- Destination Scope Banner (Active Community only, removed global vault text) -->
        <div id="upload-destination-indicator" class="upload-destination-banner"></div>

        <form id="upload-video-form">
          <!-- Media File Input (Video or Song Audio) -->
          <div class="form-group" id="media-file-group">
            <label class="form-label" id="media-field-label">Video Media Asset *</label>
            <div class="file-dropzone" id="video-dropzone">
              <input type="file" id="upload-video-file" accept="video/*" style="display: none;" />
              <div id="video-file-preview">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--tape-orange); margin-bottom: 8px;">
                  <polygon points="23 7 16 12 23 17 23 7"></polygon>
                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                </svg>
                <div style="font-weight: 700; color: #000;" id="dropzone-title">Click to select video file (MP4, WebM, MOV)</div>
                <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;" id="dropzone-subtitle">Max size 100MB (Multer &amp; Cloudinary storage)</div>
              </div>
            </div>
          </div>

          <!-- Thumbnail / Post Image Input -->
          <div class="form-group" id="thumbnail-file-group">
            <label class="form-label" id="thumbnail-field-label">Cover Thumbnail Image *</label>
            <div class="file-dropzone" id="thumbnail-dropzone">
              <input type="file" id="upload-thumbnail-file" accept="image/*" style="display: none;" required />
              <div id="thumbnail-file-preview">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: #000; margin-bottom: 8px;">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                  <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
                <div style="font-weight: 700; color: #000;" id="thumb-dropzone-title">Click to select thumbnail image (JPG, PNG, WEBP)</div>
                <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;" id="thumb-dropzone-subtitle">Recommended aspect ratio 16:9 or square (revolves on retro disk)</div>
              </div>
            </div>
          </div>

          <!-- Title Input -->
          <div class="form-group">
            <label class="form-label" id="title-field-label">Title *</label>
            <input 
              type="text" 
              id="upload-title" 
              class="form-input" 
              placeholder="e.g. Cyberpunk City Night - 4K Visuals & Synthwave" 
              required 
            />
          </div>

          <!-- Description Input -->
          <div class="form-group">
            <label class="form-label" id="desc-field-label">Description *</label>
            <textarea 
              id="upload-description" 
              class="form-textarea" 
              rows="3" 
              placeholder="Describe your stream, links, and gear used..." 
              required
            ></textarea>
          </div>

          <!-- Tags Input -->
          <div class="form-group">
            <label class="form-label">Tags (Comma separated)</label>
            <input 
              type="text" 
              id="upload-tags" 
              class="form-input" 
              placeholder="e.g. music, synthwave, lofi, beats, retro" 
            />
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 4px;">
              Tags will automatically be indexed on the physical tape shelf.
            </div>
          </div>

          <!-- Upload Progress & Status -->
          <div id="upload-status-box" style="display: none; margin-bottom: 16px; padding: 14px; background: #000000; border-radius: 0px; border: var(--border-thick);">
            <div style="display: flex; justify-content: space-between; font-size: 0.85rem; font-family: var(--font-mono); margin-bottom: 8px; color: #FFFFFF;">
              <span id="upload-status-text" style="color: var(--tape-orange); font-weight: 700;">Uploading media &amp; processing...</span>
              <span id="upload-status-percent">Processing</span>
            </div>
            <div style="width: 100%; height: 8px; background: #222222; border: 1px solid #444; overflow: hidden;">
              <div id="upload-progress-bar" style="width: 60%; height: 100%; background: var(--tape-orange);"></div>
            </div>
          </div>

          <button type="submit" class="btn-tape-primary" id="publish-submit-btn" style="width: 100%; padding: 14px; font-size: 1rem; justify-content: center;">
            Publish Video to Platform
          </button>
        </form>
      </div>
    </div>
  `;

  document.body.appendChild(modalEl);

  let currentMode = "video"; // "video" | "audio" | "post"

  const closeBtn = modalEl.querySelector("#upload-modal-close");
  const form = modalEl.querySelector("#upload-video-form");
  const mediaGroup = modalEl.querySelector("#media-file-group");
  const mediaInput = modalEl.querySelector("#upload-video-file");
  const mediaDropzone = modalEl.querySelector("#video-dropzone");
  const mediaPreview = modalEl.querySelector("#video-file-preview");

  const thumbGroup = modalEl.querySelector("#thumbnail-file-group");
  const thumbInput = modalEl.querySelector("#upload-thumbnail-file");
  const thumbDropzone = modalEl.querySelector("#thumbnail-dropzone");
  const thumbPreview = modalEl.querySelector("#thumbnail-file-preview");

  const titleInput = modalEl.querySelector("#upload-title");
  const descInput = modalEl.querySelector("#upload-description");
  const tagsInput = modalEl.querySelector("#upload-tags");

  const mediaLabel = modalEl.querySelector("#media-field-label");
  const dropzoneTitle = modalEl.querySelector("#dropzone-title");
  const dropzoneSubtitle = modalEl.querySelector("#dropzone-subtitle");
  const thumbLabel = modalEl.querySelector("#thumbnail-field-label");
  const thumbDropzoneTitle = modalEl.querySelector("#thumb-dropzone-title");
  const thumbDropzoneSubtitle = modalEl.querySelector("#thumb-dropzone-subtitle");
  const titleLabel = modalEl.querySelector("#title-field-label");
  const descLabel = modalEl.querySelector("#desc-field-label");

  const btnVideoType = modalEl.querySelector("#type-select-video");
  const btnAudioType = modalEl.querySelector("#type-select-audio");
  const btnPostType = modalEl.querySelector("#type-select-post");

  const statusBox = modalEl.querySelector("#upload-status-box");
  const statusText = modalEl.querySelector("#upload-status-text");
  const submitBtn = modalEl.querySelector("#publish-submit-btn");

  function setMode(mode) {
    currentMode = mode;
    btnVideoType.classList.toggle("active", mode === "video");
    btnAudioType.classList.toggle("active", mode === "audio");
    btnPostType.classList.toggle("active", mode === "post");

    if (mode === "post") {
      mediaGroup.style.display = "none";
      mediaInput.removeAttribute("required");

      thumbGroup.style.display = "block";
      thumbLabel.textContent = "Post Image Asset * (JPG, PNG, WEBP, GIF)";
      if (thumbDropzoneTitle) thumbDropzoneTitle.textContent = "Click to select post image (JPG, PNG, WEBP, GIF)";
      if (thumbDropzoneSubtitle) thumbDropzoneSubtitle.textContent = "High-resolution photograph, retro artwork, graphic still";
      titleLabel.textContent = "Post Title *";
      titleInput.placeholder = "e.g. Neon Horizon - Tokyo 1989 Snapshot";
      descLabel.textContent = "Post Content / Caption *";
      descInput.placeholder = "Write a caption, story, equipment, or details about this post...";
      tagsInput.placeholder = "e.g. photography, art, retro, aesthetic, cyberpunk";
      submitBtn.textContent = "Publish Post to Shelf 🖼️";
    } else if (mode === "audio") {
      mediaGroup.style.display = "block";
      mediaInput.setAttribute("required", "");
      mediaLabel.textContent = "Song Audio Track Asset * (MP3, WAV, AAC, FLAC, M4A, OGG)";
      mediaInput.accept = "audio/*, .mp3, .wav, .aac, .ogg, .flac, .m4a, .wma";
      dropzoneTitle.textContent = "Click to select Song / Audio track (MP3, WAV, AAC, FLAC, M4A)";
      dropzoneSubtitle.innerHTML = "Plays with <strong>revolving retro disk &amp; hi-fi player</strong>";

      thumbGroup.style.display = "block";
      thumbLabel.textContent = "Album Cover Art / Disk Center Thumbnail *";
      if (thumbDropzoneTitle) thumbDropzoneTitle.textContent = "Click to select thumbnail image (JPG, PNG, WEBP)";
      if (thumbDropzoneSubtitle) thumbDropzoneSubtitle.textContent = "Image will be placed in the center of the revolving disk!";
      titleLabel.textContent = "Song Title *";
      titleInput.placeholder = "e.g. Midnight Waves - Synthwave Lofi Beats";
      descLabel.textContent = "Artist / Song Info & Lyrics *";
      descInput.placeholder = "Artist name, track details, album, gear used, lyrics...";
      tagsInput.placeholder = "e.g. music, synthwave, lofi, beats, retro";
      submitBtn.textContent = "Publish Song to Platform 🎵";
    } else {
      mediaGroup.style.display = "block";
      mediaInput.setAttribute("required", "");
      mediaLabel.textContent = "Video Media Asset *";
      mediaInput.accept = "video/*";
      dropzoneTitle.textContent = "Click to select video file (MP4, WebM, MOV)";
      dropzoneSubtitle.textContent = "Max size 100MB (Multer & Cloudinary storage)";

      thumbGroup.style.display = "block";
      thumbLabel.textContent = "Cover Thumbnail Image *";
      if (thumbDropzoneTitle) thumbDropzoneTitle.textContent = "Click to select thumbnail image (JPG, PNG, WEBP)";
      if (thumbDropzoneSubtitle) thumbDropzoneSubtitle.textContent = "Recommended aspect ratio 16:9";
      titleLabel.textContent = "Video Title *";
      titleInput.placeholder = "e.g. Cyberpunk City Night - 4K Visuals & Synthwave";
      descLabel.textContent = "Description *";
      descInput.placeholder = "Describe your stream, links, and gear used...";
      tagsInput.placeholder = "e.g. gaming, synthwave, cyberpunk, tutorial, tech";
      submitBtn.textContent = "Publish Video to Platform";
    }

    // Reset media input value & previews if switching mode
    mediaInput.value = "";
    resetMediaPreview();
  }

  btnVideoType.addEventListener("click", () => setMode("video"));
  btnAudioType.addEventListener("click", () => setMode("audio"));
  btnPostType.addEventListener("click", () => setMode("post"));

  function resetMediaPreview() {
    if (currentMode === "audio") {
      mediaPreview.innerHTML = `
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--tape-orange); margin-bottom: 8px;">
          <circle cx="12" cy="12" r="10"></circle>
          <circle cx="12" cy="12" r="3"></circle>
          <line x1="12" y1="2" x2="12" y2="4"></line>
        </svg>
        <div style="font-weight: 700; color: #000;">Click to select Song / Audio track (MP3, WAV, AAC, FLAC, M4A)</div>
        <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">Plays with <strong>revolving retro disk &amp; hi-fi player</strong></div>
      `;
    } else {
      mediaPreview.innerHTML = `
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--tape-orange); margin-bottom: 8px;">
          <polygon points="23 7 16 12 23 17 23 7"></polygon>
          <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
        </svg>
        <div style="font-weight: 700; color: #000;">Click to select video file (MP4, WebM, MOV)</div>
        <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">Max size 100MB (Multer &amp; Cloudinary storage)</div>
      `;
    }
  }

  function resetThumbPreview() {
    if (currentMode === "post") {
      thumbPreview.innerHTML = `
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: #000; margin-bottom: 8px;">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <circle cx="8.5" cy="8.5" r="1.5"></circle>
          <polyline points="21 15 16 10 5 21"></polyline>
        </svg>
        <div style="font-weight: 700; color: #000;" id="thumb-dropzone-title">Click to select post image (JPG, PNG, WEBP, GIF)</div>
        <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;" id="thumb-dropzone-subtitle">High-resolution photograph, retro artwork, graphic still</div>
      `;
    } else {
      thumbPreview.innerHTML = `
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: #000; margin-bottom: 8px;">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <circle cx="8.5" cy="8.5" r="1.5"></circle>
          <polyline points="21 15 16 10 5 21"></polyline>
        </svg>
        <div style="font-weight: 700; color: #000;" id="thumb-dropzone-title">Click to select thumbnail image (JPG, PNG, WEBP)</div>
        <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;" id="thumb-dropzone-subtitle">${currentMode === "audio" ? "Image will be placed in the center of the revolving disk!" : "Recommended aspect ratio 16:9"}</div>
      `;
    }
  }

  const closeModal = () => {
    modalEl.classList.remove("open");
  };

  closeBtn.addEventListener("click", closeModal);
  modalEl.addEventListener("click", (e) => {
    if (e.target === modalEl) closeModal();
  });

  const updateDestinationBanner = () => {
    const activeCommunity = store.getState().activeCommunity;
    const destIndicator = modalEl.querySelector("#upload-destination-indicator");
    if (destIndicator) {
      if (activeCommunity) {
        destIndicator.style.display = "block";
        destIndicator.innerHTML = `
          <div style="background: #111; border: 2px solid var(--tape-orange); padding: 12px; margin-bottom: 16px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
              <span style="font-family: var(--font-mono); font-size: 0.75rem; background: var(--tape-orange); color: #000; font-weight: 800; padding: 2px 6px;">COMMUNITY DESTINATION</span>
              <span style="font-family: var(--font-mono); font-size: 0.75rem; color: #888;">${activeCommunity.isPrivate ? "🔒 PRIVATE" : "🌐 PUBLIC"}</span>
            </div>
            <div style="font-size: 1rem; font-weight: 800; color: #fff; margin-top: 6px;">
              ${escapeHtml(activeCommunity.name)}
            </div>
            <div style="font-size: 0.78rem; color: #aaa; margin-top: 2px;">
              This asset will be catalogued exclusively inside this community shelf.
            </div>
          </div>
        `;
      } else {
        destIndicator.style.display = "block";
        destIndicator.innerHTML = `
          <div style="background: #111; border: 2px dashed var(--tape-orange); padding: 14px; margin-bottom: 16px;">
            <div style="font-family: var(--font-mono); font-size: 0.75rem; color: var(--tape-orange); font-weight: 800; margin-bottom: 4px;">NO ACTIVE COMMUNITY</div>
            <p style="font-size: 0.85rem; color: #ccc; margin: 0 0 10px 0;">All tapes and memories on RetroTape belong to a community. Please join or create a community first to upload.</p>
            <button type="button" class="btn btn-sm btn-primary" id="upload-join-comm-first-btn" style="font-size: 0.75rem;">+ Explore Communities</button>
          </div>
        `;
        destIndicator.querySelector("#upload-join-comm-first-btn")?.addEventListener("click", () => {
          closeModal();
          const sec = document.getElementById("join-communities-section");
          if (sec) {
            sec.scrollIntoView({ behavior: "smooth" });
          } else {
            window.dispatchEvent(new CustomEvent("modal:open-discover-communities"));
          }
        });
      }
    }
  };

  window.addEventListener("modal:open-upload", (e) => {
    if (e.detail?.mediaType === "post" || e.detail?.mode === "post") {
      setMode("post");
    } else if (e.detail?.mediaType === "audio" || e.detail?.mode === "audio") {
      setMode("audio");
    } else if (e.detail?.mediaType === "video" || e.detail?.mode === "video") {
      setMode("video");
    }
    updateDestinationBanner();
    modalEl.classList.add("open");
  });

  // Media Dropzone file select
  mediaDropzone.addEventListener("click", () => mediaInput.click());
  mediaInput.addEventListener("change", () => {
    const file = mediaInput.files[0];
    if (file) {
      const isAudio = currentMode === "audio" || file.type.startsWith("audio/");
      mediaPreview.innerHTML = `
        <div style="color: var(--tape-orange); font-weight: 800; font-family: var(--font-mono);">
          ${isAudio ? "🎵 SONG AUDIO SELECTED:" : "📹 VIDEO TAPE SELECTED:"}
        </div>
        <div style="font-weight: 700; color: #000; margin-top: 2px;">${escapeHtml(file.name)}</div>
        <div style="font-size: 0.8rem; color: var(--text-muted); font-family: var(--font-mono);">${(file.size / (1024 * 1024)).toFixed(2)} MB</div>
      `;
    }
  });

  // Thumbnail / Post Image Dropzone file select
  thumbDropzone.addEventListener("click", () => thumbInput.click());
  thumbInput.addEventListener("change", () => {
    const file = thumbInput.files[0];
    if (file) {
      const isPost = currentMode === "post";
      const objectUrl = URL.createObjectURL(file);
      thumbPreview.innerHTML = `
        <div style="display: flex; align-items: center; gap: 14px; text-align: left;">
          <img src="${objectUrl}" alt="Preview" style="width: 60px; height: 60px; object-fit: cover; border: 2px solid #000; box-shadow: 2px 2px 0px #000; flex-shrink: 0;" />
          <div>
            <div style="color: var(--tape-orange); font-weight: 800; font-family: var(--font-mono); font-size: 0.78rem;">
              ${isPost ? "📷 POST IMAGE SELECTED:" : "🖼️ COVER ART SELECTED:"}
            </div>
            <div style="font-weight: 700; color: #000; margin-top: 2px; font-size: 0.9rem; word-break: break-all;">${escapeHtml(file.name)}</div>
            <div style="font-size: 0.8rem; color: var(--text-muted); font-family: var(--font-mono);">${(file.size / 1024).toFixed(0)} KB</div>
          </div>
        </div>
      `;
    }
  });

  // Form Submission
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const mediaFile = mediaInput.files[0];
    const thumbFile = thumbInput.files[0];
    const title = titleInput.value.trim();
    const description = descInput.value.trim();
    const tags = tagsInput.value.trim();

    if (currentMode === "post") {
      if (!thumbFile) {
        showToast("Please select an image for your post", "error");
        return;
      }
    } else {
      if (!mediaFile || !thumbFile) {
        showToast(
          currentMode === "audio"
            ? "Please select both a song audio file and an album cover image"
            : "Please select both a video file and thumbnail image",
          "error"
        );
        return;
      }
    }

    if (!title || !description) {
      showToast("Please enter a title and description", "error");
      return;
    }

    // Prepare FormData matching multer field names
    const formData = new FormData();
    if (currentMode === "post") {
      formData.append("thumbnail", thumbFile);
      formData.append("image", thumbFile);
      formData.append("mediaType", "post");
    } else if (currentMode === "audio") {
      formData.append("audioFile", mediaFile);
      formData.append("thumbnail", thumbFile);
      formData.append("mediaType", "audio");
    } else {
      formData.append("videoFile", mediaFile);
      formData.append("thumbnail", thumbFile);
      formData.append("mediaType", "video");
    }
    formData.append("title", title);
    formData.append("description", description);

    const activeCommId = store.getState().activeCommunityId;
    if (!activeCommId) {
      showToast("Please join a community first before publishing tapes", "error");
      return;
    }
    formData.append("communityId", activeCommId);

    if (tags) {
      formData.append("tags", tags);
    } else if (currentMode === "audio") {
      formData.append("tags", "music,song,audio");
    } else if (currentMode === "post") {
      formData.append("tags", "post,photo,image");
    } else {
      formData.append("tags", "video,tape,stream");
    }

    // Show Progress State
    statusBox.style.display = "block";
    statusText.textContent =
      currentMode === "post"
        ? "Uploading image post to cloud..."
        : currentMode === "audio"
        ? "Uploading audio track & album art..."
        : "Uploading video assets to cloud...";
    submitBtn.disabled = true;
    submitBtn.style.opacity = "0.5";

    try {
      const res = await api.publishVideo(formData);
      showToast(
        currentMode === "post"
          ? "🎉 Image post published successfully to shelf!"
          : currentMode === "audio"
          ? "🎉 Song published! Spinning on retro disk player!"
          : "🎉 Video published successfully to tape shelf!",
        "success"
      );
      form.reset();
      resetMediaPreview();
      resetThumbPreview();
      closeModal();

      // Trigger popular tags reload
      window.dispatchEvent(new CustomEvent("tags:updated"));

      // Navigate to watch/play view for the newly created media
      if (res?._id) {
        store.setView("watch", { videoId: res._id });
      } else {
        store.setView("explore");
      }
    } catch (error) {
      console.error("Upload media error:", error);
      showToast(error.message || "Failed to publish media asset. Check file format.", "error");
    } finally {
      statusBox.style.display = "none";
      submitBtn.disabled = false;
      submitBtn.style.opacity = "1";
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
