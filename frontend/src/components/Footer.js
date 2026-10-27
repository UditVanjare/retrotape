// RetroTape Footer Component
// Brutalist full-width single-line black footer with slide drawers for legal specs

import { openLegalSlide } from "./LegalSlideModal.js";

export function renderFooter(container) {
  if (!container) return;

  container.innerHTML = `
    <footer class="site-footer">
      <div class="footer-col-left">
        <span class="footer-copyright">&copy; 2026 RetroTape. All rights reserved.</span>
      </div>

      <div class="footer-col-center">
        <a href="https://x.com" target="_blank" rel="noopener noreferrer" class="footer-link">X</a>
        <a href="https://discord.com" target="_blank" rel="noopener noreferrer" class="footer-link">Discord</a>
        <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" class="footer-link">Instagram</a>
        <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" class="footer-link">YouTube</a>
      </div>

      <div class="footer-col-right">
        <button type="button" class="footer-link footer-btn" id="footer-terms-btn">Terms &amp; Conditions</button>
        <button type="button" class="footer-link footer-btn" id="footer-privacy-btn">Privacy Policy</button>
      </div>
    </footer>
  `;

  const termsBtn = container.querySelector("#footer-terms-btn");
  const privacyBtn = container.querySelector("#footer-privacy-btn");

  termsBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    openLegalSlide("terms");
  });

  privacyBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    openLegalSlide("privacy");
  });
}
