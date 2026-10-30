// Format seconds into MM:SS or HH:MM:SS (padded like 00:15, 00:05)
export function formatDuration(seconds) {
  if (!seconds || isNaN(seconds)) return "00:00";
  const secNum = Math.floor(seconds);
  const hours = Math.floor(secNum / 3600);
  const minutes = Math.floor((secNum % 3600) / 60);
  const secs = secNum % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

// Generate up to 2 uppercase initials from a name (e.g. "udit vanjare" -> "UV")
export function getInitials(name = "User") {
  if (!name || typeof name !== "string") return "UV";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

// Format numbers into 1.2K, 3.4M, etc.
export function formatViews(views) {
  if (views === undefined || views === null) return "0 views";
  const num = Number(views) || 0;
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1).replace(/\.0$/, "") + "M views";
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K views";
  }
  return `${num} view${num === 1 ? "" : "s"}`;
}

export function formatNumber(num) {
  const n = Number(num) || 0;
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  return n.toLocaleString();
}

// Format relative date (e.g. 2 days ago)
export function formatTimeAgo(dateString) {
  if (!dateString) return "just now";
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return "just now";
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) return `${diffInDays}d ago`;
  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) return `${diffInMonths}mo ago`;
  const diffInYears = Math.floor(diffInDays / 365);
  return `${diffInYears}y ago`;
}

// Generate fallback avatar URL with username & Cloudinary auto-compression
export function getAvatarUrl(url, name = "User") {
  if (url && typeof url === "string" && url.trim().length > 0) {
    if (url.includes("cloudinary.com") && !url.includes("f_auto")) {
      return url.replace("/upload/", "/upload/f_auto,q_auto,w_160,c_fill/");
    }
    return url;
  }
  return `https://api.dicebear.com/7.x/bottts-neutral/svg?seed=${encodeURIComponent(name)}&backgroundColor=061a15`;
}

function escapeXml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Generate fallback thumbnail with Cloudinary auto-compression (preserves full uncropped image ratio)
export function getThumbnailUrl(url) {
  if (url && typeof url === "string" && url.trim().length > 0) {
    if (url.includes("cloudinary.com") && !url.includes("f_auto")) {
      return url.replace("/upload/", "/upload/f_auto,q_auto,w_800,c_limit/");
    }
    return url;
  }
  return "/retro-empty-tape.svg";
}

// Generate playlist cover URL with retro cassette tape styling for empty playlists
export function getPlaylistCoverUrl(videos, playlistName = "Untitled mixtape") {
  if (Array.isArray(videos) && videos.length > 0 && videos[0]?.thumbnail) {
    return getThumbnailUrl(videos[0].thumbnail);
  }
  const safeTitle = (playlistName || "Untitled mixtape").slice(0, 24).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 380" width="100%" height="100%">
  <rect x="10" y="10" width="580" height="360" rx="14" fill="#141414" stroke="#000000" stroke-width="4"/>
  <rect x="36" y="28" width="528" height="300" rx="8" fill="#1E1E1E" stroke="#333333" stroke-width="2"/>
  <rect x="52" y="44" width="496" height="150" fill="#FF3E00" stroke="#000000" stroke-width="3"/>
  <rect x="52" y="44" width="496" height="12" fill="#000000"/>
  <text x="70" y="76" font-family="'Space Mono', monospace" font-size="12" font-weight="700" fill="#000000" letter-spacing="2">RETROTAPE VAULT // HIGH BIAS 60</text>
  <rect x="444" y="62" width="88" height="24" fill="#000000"/>
  <text x="488" y="78" font-family="'Space Grotesk', sans-serif" font-size="12" font-weight="900" fill="#FFFFFF" text-anchor="middle">SIDE A</text>
  <text x="70" y="128" font-family="'Space Grotesk', sans-serif" font-size="26" font-weight="900" fill="#000000" letter-spacing="-0.5">${escapeXml(safeTitle)}</text>
  <text x="70" y="160" font-family="'Space Mono', monospace" font-size="13" font-weight="700" fill="#000000">BLANK TAPE • 0 CLIPS RECORDED</text>
  <rect x="150" y="210" width="300" height="96" rx="6" fill="#E7E4DC" stroke="#000000" stroke-width="3"/>
  <rect x="200" y="250" width="200" height="16" fill="#3A2A20" opacity="0.8"/>
  <g transform="translate(210, 258)">
    <circle cx="0" cy="0" r="32" fill="#000000" stroke="#333" stroke-width="2"/>
    <circle cx="0" cy="0" r="14" fill="#E7E4DC" stroke="#000000" stroke-width="2"/>
    <rect x="-3" y="-22" width="6" height="6" fill="#E7E4DC"/>
    <rect x="-3" y="16" width="6" height="6" fill="#E7E4DC"/>
    <rect x="-22" y="-3" width="6" height="6" fill="#E7E4DC"/>
    <rect x="16" y="-3" width="6" height="6" fill="#E7E4DC"/>
  </g>
  <g stroke="#000000" stroke-width="1.5" opacity="0.6">
    <line x1="265" y1="250" x2="265" y2="266"/>
    <line x1="280" y1="246" x2="280" y2="270"/>
    <line x1="300" y1="242" x2="300" y2="274"/>
    <line x1="320" y1="246" x2="320" y2="270"/>
    <line x1="335" y1="250" x2="335" y2="266"/>
  </g>
  <g transform="translate(390, 258)">
    <circle cx="0" cy="0" r="32" fill="#000000" stroke="#333" stroke-width="2"/>
    <circle cx="0" cy="0" r="14" fill="#E7E4DC" stroke="#000000" stroke-width="2"/>
    <rect x="-3" y="-22" width="6" height="6" fill="#E7E4DC"/>
    <rect x="-3" y="16" width="6" height="6" fill="#E7E4DC"/>
    <rect x="-22" y="-3" width="6" height="6" fill="#E7E4DC"/>
    <rect x="16" y="-3" width="6" height="6" fill="#E7E4DC"/>
  </g>
  <polygon points="120,360 160,320 440,320 480,360" fill="#0E0E0E" stroke="#000000" stroke-width="2"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

