// RetroTape Legal Slide Drawer (Terms & Conditions / Privacy Policy)
// Brutalist off-canvas slide panel matching RetroTape aesthetic

let isInitialized = false;
let modalEl = null;
let currentTab = "terms";

export function initLegalSlideModal() {
  if (isInitialized && document.getElementById("legal-slide-overlay")) return;

  modalEl = document.createElement("div");
  modalEl.className = "legal-slide-overlay";
  modalEl.id = "legal-slide-overlay";
  modalEl.setAttribute("aria-hidden", "true");

  modalEl.innerHTML = `
    <aside class="legal-slide-drawer" id="legal-slide-drawer" role="dialog" aria-modal="true" aria-labelledby="legal-slide-title">
      <!-- HEADER -->
      <div class="legal-slide-header">
        <div>
          <div class="legal-tag">RETROTAPE // COMPLIANCE &amp; POLICIES</div>
          <h2 class="legal-title" id="legal-slide-title">LEGAL SPECIFICATION</h2>
        </div>
        <button type="button" class="legal-close-btn" id="legal-slide-close" title="Close (Esc)" aria-label="Close legal slide">
          <span>✕</span> ESC
        </button>
      </div>

      <!-- TABS -->
      <div class="legal-tabs-bar" role="tablist">
        <button 
          type="button" 
          class="legal-tab-btn active" 
          id="legal-tab-terms" 
          role="tab" 
          aria-selected="true" 
          aria-controls="legal-content-terms"
          data-tab="terms"
        >
          Terms &amp; Conditions
        </button>
        <button 
          type="button" 
          class="legal-tab-btn" 
          id="legal-tab-privacy" 
          role="tab" 
          aria-selected="false" 
          aria-controls="legal-content-privacy"
          data-tab="privacy"
        >
          Privacy Policy
        </button>
      </div>

      <!-- BODY CONTENT -->
      <div class="legal-slide-body" id="legal-slide-body">
        <!-- 1. TERMS & CONDITIONS VIEW -->
        <div class="legal-tab-content active" id="legal-content-terms" role="tabpanel" aria-labelledby="legal-tab-terms">
          <div class="legal-badge-pill">SPEC_REV: 2.6 // EFFECTIVE DATE: OCTOBER 2026</div>

          <div class="legal-intro-banner">
            <h3 class="legal-intro-title">Terms of Broadcast &amp; Platform Operation</h3>
            <p class="legal-intro-desc">
              Please inspect the following terms carefully before creating channels, broadcasting tape recordings, 
              participating in community networks, or using RetroTape streaming infrastructure.
            </p>
          </div>

          <div class="legal-section">
            <h4 class="legal-section-title">
              <span class="legal-section-num">[01]</span> ACCEPTANCE &amp; ACCOUNT CITIZENSHIP
            </h4>
            <p class="legal-section-text">
              By accessing, browsing, or initializing an account on RetroTape ("the Platform"), you consent to be legally 
              bound by these Terms &amp; Conditions. If you are operating a creator channel or community hub on behalf of a group or organization, 
              you verify you possess full authorization to bind that entity to this specification.
            </p>
          </div>

          <div class="legal-section">
            <h4 class="legal-section-title">
              <span class="legal-section-num">[02]</span> TAPE RECORDINGS &amp; INTELLECTUAL PROPERTY
            </h4>
            <p class="legal-section-text">
              You retain full copyright ownership of video broadcasts, audio tracks, and custom cassette artwork submitted 
              to RetroTape. By uploading media content, you grant RetroTape a global, non-exclusive license to encode, optimize, 
              generate streaming thumbnails, and distribute video streams via our Content Delivery Network (CDN) pipeline.
            </p>
            <ul class="legal-section-list">
              <li>You warrant that you possess all intellectual property rights and necessary synchronization licenses.</li>
              <li>Unauthorized distribution of protected commercial recordings without license will trigger immediate tape takedown.</li>
              <li>Repetitive copyright infringement may lead to permanent tape vault revocation.</li>
            </ul>
          </div>

          <div class="legal-section">
            <h4 class="legal-section-title">
              <span class="legal-section-num">[03]</span> COMMUNITY SIGNALS &amp; BROADCAST CONDUCT
            </h4>
            <p class="legal-section-text">
              RetroTape thrives on creator autonomy and retro digital culture. When sharing short broadcast signals, 
              comments, or managing community hubs, users must adhere to constructive interaction:
            </p>
            <div class="legal-highlight-box">
              PROHIBITED CONDUCT: Harassment, automated scraping attacks, hate speech, malicious script injections, 
              or non-consensual media distribution. Violations result in instant signal suppression.
            </div>
          </div>

          <div class="legal-section">
            <h4 class="legal-section-title">
              <span class="legal-section-num">[04]</span> CLOUDINARY MEDIA VAULT &amp; PURGING
            </h4>
            <p class="legal-section-text">
              RetroTape integrates high-performance Cloudinary cloud infrastructure to host video files and artwork. 
              When a creator deletes a tape recording, channel banner, or avatar, our system dispatches synchronous 
              invalidation hooks to Cloudinary to permanently purge the binary asset from storage.
            </p>
          </div>

          <div class="legal-section">
            <h4 class="legal-section-title">
              <span class="legal-section-num">[05]</span> SERVICE CONTINUITY &amp; LIABILITY LIMITS
            </h4>
            <p class="legal-section-text">
              RetroTape is provided on an "as-is" and "as-available" architectural basis. While we strive for 99.9% 
              streaming uptime and zero playback latency, we make no express warranties regarding uninterrupted connectivity 
              or third-party network packet preservation.
            </p>
          </div>
        </div>

        <!-- 2. PRIVACY POLICY VIEW -->
        <div class="legal-tab-content" id="legal-content-privacy" role="tabpanel" aria-labelledby="legal-tab-privacy">
          <div class="legal-badge-pill">DATA_PRIVACY_STANDARD // SECURE TRANSMISSION</div>

          <div class="legal-intro-banner">
            <h3 class="legal-intro-title">User Privacy &amp; Data Safeguards</h3>
            <p class="legal-intro-desc">
              Your digital footprint matters. This privacy charter explains how RetroTape stores, manages, 
              and protects account telemetry, video streaming data, and community credentials.
            </p>
          </div>

          <div class="legal-section">
            <h4 class="legal-section-title">
              <span class="legal-section-num">[01]</span> INFORMATION COLLECTED
            </h4>
            <p class="legal-section-text">
              We exclusively gather data necessary to operate your creator workspace and video feeds:
            </p>
            <ul class="legal-section-list">
              <li><strong>Account Credentials:</strong> Username, display name, verified email, and bcrypt salted password hashes.</li>
              <li><strong>Broadcasting Assets:</strong> Uploaded video clips, tape durations, custom cassette covers, and playlist groupings.</li>
              <li><strong>Interaction Signals:</strong> Watch records, like/dislike counts, channel subscriptions, and community hub memberships.</li>
            </ul>
          </div>

          <div class="legal-section">
            <h4 class="legal-section-title">
              <span class="legal-section-num">[02]</span> PURPOSE &amp; APPLICATION OF DATA
            </h4>
            <p class="legal-section-text">
              Collected records are employed strictly to power video transcoding, render customized cassette shelves, 
              deliver playlist queues, authenticate sessions via secure JWT tokens, and prevent unauthorized credential access. 
              We never sell creator analytics or telemetry to third-party ad brokers.
            </p>
          </div>

          <div class="legal-section">
            <h4 class="legal-section-title">
              <span class="legal-section-num">[03]</span> COOKIES &amp; LOCAL SESSION STORAGE
            </h4>
            <p class="legal-section-text">
              RetroTape uses browser LocalStorage and essential HTTP cookies solely for maintaining authentication state, 
              turntable volume preferences, and active community navigation. We operate zero cross-site behavioral tracking scripts.
            </p>
          </div>

          <div class="legal-section">
            <h4 class="legal-section-title">
              <span class="legal-section-num">[04]</span> DATA PURGE &amp; RIGHT TO ERASURE
            </h4>
            <p class="legal-section-text">
              Under global data privacy regulations (GDPR &amp; CCPA), you maintain absolute right of erasure. 
              Deleting your account or tapes through the Settings dialog immediately initiates a cryptographic purge of your database records 
              and associated Cloudinary CDN media assets.
            </p>
            <div class="legal-highlight-box">
              DATA CONTACT: For data archive inquiries or security disclosures, reach our infrastructure team directly at 
              privacy@retrotape.dev.
            </div>
          </div>
        </div>
      </div>

      <!-- FOOTER -->
      <div class="legal-slide-footer">
        <button type="button" class="legal-switch-btn" id="legal-switch-tab-btn">
          Switch to Privacy Policy &rarr;
        </button>
        <button type="button" class="legal-footer-close-btn" id="legal-footer-close">
          Close Specification
        </button>
      </div>
    </aside>
  `;

  document.body.appendChild(modalEl);

  // Wire event handlers
  const closeBtn = modalEl.querySelector("#legal-slide-close");
  const footerCloseBtn = modalEl.querySelector("#legal-footer-close");
  const tabTerms = modalEl.querySelector("#legal-tab-terms");
  const tabPrivacy = modalEl.querySelector("#legal-tab-privacy");
  const switchBtn = modalEl.querySelector("#legal-switch-tab-btn");

  const handleClose = () => closeLegalSlide();
  closeBtn?.addEventListener("click", handleClose);
  footerCloseBtn?.addEventListener("click", handleClose);

  // Click on backdrop outside drawer
  modalEl.addEventListener("click", (e) => {
    if (e.target === modalEl) handleClose();
  });

  // Tab switching
  tabTerms?.addEventListener("click", () => switchTab("terms"));
  tabPrivacy?.addEventListener("click", () => switchTab("privacy"));

  switchBtn?.addEventListener("click", () => {
    switchTab(currentTab === "terms" ? "privacy" : "terms");
  });

  // Global ESC key listener
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl?.classList.contains("open")) {
      handleClose();
    }
  });

  // Global window event listeners
  window.addEventListener("modal:open-terms", () => openLegalSlide("terms"));
  window.addEventListener("modal:open-privacy", () => openLegalSlide("privacy"));
  window.addEventListener("modal:close-legal", () => closeLegalSlide());

  isInitialized = true;
}

function switchTab(tabKey) {
  if (!modalEl) return;
  currentTab = tabKey;

  const tabTerms = modalEl.querySelector("#legal-tab-terms");
  const tabPrivacy = modalEl.querySelector("#legal-tab-privacy");
  const contentTerms = modalEl.querySelector("#legal-content-terms");
  const contentPrivacy = modalEl.querySelector("#legal-content-privacy");
  const switchBtn = modalEl.querySelector("#legal-switch-tab-btn");
  const titleEl = modalEl.querySelector("#legal-slide-title");
  const bodyEl = modalEl.querySelector("#legal-slide-body");

  if (tabKey === "terms") {
    tabTerms?.classList.add("active");
    tabTerms?.setAttribute("aria-selected", "true");
    tabPrivacy?.classList.remove("active");
    tabPrivacy?.setAttribute("aria-selected", "false");

    contentTerms?.classList.add("active");
    contentPrivacy?.classList.remove("active");

    if (titleEl) titleEl.textContent = "TERMS & CONDITIONS";
    if (switchBtn) switchBtn.innerHTML = "Switch to Privacy Policy &rarr;";
  } else {
    tabPrivacy?.classList.add("active");
    tabPrivacy?.setAttribute("aria-selected", "true");
    tabTerms?.classList.remove("active");
    tabTerms?.setAttribute("aria-selected", "false");

    contentPrivacy?.classList.add("active");
    contentTerms?.classList.remove("active");

    if (titleEl) titleEl.textContent = "PRIVACY POLICY";
    if (switchBtn) switchBtn.innerHTML = "&larr; Switch to Terms & Conditions";
  }

  // Scroll body to top upon tab switch
  if (bodyEl) bodyEl.scrollTop = 0;
}

export function openLegalSlide(tabKey = "terms") {
  if (!isInitialized || !document.getElementById("legal-slide-overlay")) {
    initLegalSlideModal();
  }

  switchTab(tabKey);

  modalEl.classList.add("open");
  modalEl.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";

  // Focus close button for accessibility
  setTimeout(() => {
    modalEl.querySelector("#legal-slide-close")?.focus();
  }, 50);
}

export function closeLegalSlide() {
  if (!modalEl) return;
  modalEl.classList.remove("open");
  modalEl.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}
