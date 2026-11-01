// RetroTape Centralized SEO & Metadata Manager
// Manages document title, meta tags (description, keywords, robots, author),
// Open Graph, Twitter Cards, canonical links, and Schema.org JSON-LD structured data.

const SITE_NAME = "RetroTape";
const DEFAULT_TITLE = "RetroTape - Sovereign Community Tape Vaults & Analog Streaming";
const DEFAULT_DESCRIPTION =
  "RetroTape is an authentic physical-analog tape archive and streaming sanctuary. Curate community vaults, spin tracks on retro turntables, and share sovereign video memories.";
const DEFAULT_KEYWORDS =
  "retrotape, analog tape, physical archive, vhs player, retro turntable, video streaming, community vaults, lo-fi audio, sovereign media, retro web, cassette tape";
const DEFAULT_OG_IMAGE = "/og-preview.svg";

/**
 * Get the current base URL / origin
 */
function getBaseUrl() {
  if (typeof window !== "undefined" && window.location) {
    return window.location.origin;
  }
  return "https://retrotape.local";
}

/**
 * Ensure an absolute URL
 */
function ensureAbsoluteUrl(url) {
  if (!url) return `${getBaseUrl()}${DEFAULT_OG_IMAGE}`;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  const cleanUrl = url.startsWith("/") ? url : `/${url}`;
  return `${getBaseUrl()}${cleanUrl}`;
}

/**
 * Set or create a <meta> element in <head>
 */
function setMetaTag(name, content, isProperty = false) {
  if (!content && content !== "") return;
  const attr = isProperty ? "property" : "name";
  let meta = document.head.querySelector(`meta[${attr}="${name}"]`);
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute(attr, name);
    document.head.appendChild(meta);
  }
  meta.setAttribute("content", content);
}

/**
 * Set or create a <link> element in <head>
 */
function setLinkTag(rel, href) {
  if (!href) return;
  let link = document.head.querySelector(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", rel);
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

/**
 * Set or create Schema.org JSON-LD structured data script
 */
function setJsonLd(data) {
  let script = document.getElementById("retrotape-structured-data");
  if (!script) {
    script = document.createElement("script");
    script.id = "retrotape-structured-data";
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }
  try {
    script.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    console.warn("Failed to stringify JSON-LD data:", err);
  }
}

/**
 * Generate default site schema (WebSite with Sitelinks Search + Organization)
 */
export function getDefaultJsonLd() {
  const origin = getBaseUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        "url": origin,
        "name": SITE_NAME,
        "description": DEFAULT_DESCRIPTION,
        "potentialAction": {
          "@type": "SearchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": `${origin}/explore?q={search_term_string}`
          },
          "query-input": "required name=search_term_string"
        },
        "inLanguage": "en-US"
      },
      {
        "@type": "Organization",
        "@id": `${origin}/#organization`,
        "name": SITE_NAME,
        "url": origin,
        "logo": {
          "@type": "ImageObject",
          "url": `${origin}/og-preview.svg`,
          "width": 1200,
          "height": 630
        },
        "description": DEFAULT_DESCRIPTION
      }
    ]
  };
}

/**
 * Convert duration in seconds to ISO 8601 duration format (e.g. PT4M12S)
 */
function formatIsoDuration(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  let res = "PT";
  if (hours > 0) res += `${hours}H`;
  if (minutes > 0) res += `${minutes}M`;
  res += `${secs}S`;
  return res;
}

/**
 * Core function to update all SEO tags simultaneously
 */
export function setPageSeo({
  title,
  description,
  keywords,
  canonicalUrl,
  ogType = "website",
  ogImage,
  ogImageAlt,
  noindex = false,
  jsonLd = null,
} = {}) {
  const pageTitle = title || DEFAULT_TITLE;
  const pageDesc = description || DEFAULT_DESCRIPTION;
  const pageKeywords = keywords || DEFAULT_KEYWORDS;
  const pageImage = ensureAbsoluteUrl(ogImage || DEFAULT_OG_IMAGE);
  const pageImageAlt = ogImageAlt || `${SITE_NAME} Analog Archive Preview`;
  const canonical = canonicalUrl ? ensureAbsoluteUrl(canonicalUrl) : window.location.href.split("?")[0];
  const robots = noindex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

  // Document Title
  document.title = pageTitle;

  // Standard Metadata
  setMetaTag("description", pageDesc);
  setMetaTag("keywords", pageKeywords);
  setMetaTag("robots", robots);
  setMetaTag("author", SITE_NAME);

  // Canonical Link
  setLinkTag("canonical", canonical);

  // Open Graph / Facebook
  setMetaTag("og:site_name", SITE_NAME, true);
  setMetaTag("og:type", ogType, true);
  setMetaTag("og:title", pageTitle, true);
  setMetaTag("og:description", pageDesc, true);
  setMetaTag("og:url", window.location.href, true);
  setMetaTag("og:image", pageImage, true);
  setMetaTag("og:image:alt", pageImageAlt, true);
  setMetaTag("og:locale", "en_US", true);

  // Twitter Cards
  setMetaTag("twitter:card", "summary_large_image");
  setMetaTag("twitter:site", "@retrotape");
  setMetaTag("twitter:title", pageTitle);
  setMetaTag("twitter:description", pageDesc);
  setMetaTag("twitter:image", pageImage);
  setMetaTag("twitter:image:alt", pageImageAlt);

  // Structured Data (JSON-LD)
  setJsonLd(jsonLd || getDefaultJsonLd());

  // Notify listeners (analytics, testing, etc.)
  try {
    window.dispatchEvent(
      new CustomEvent("seo:update", {
        detail: { title: pageTitle, description: pageDesc, canonical, robots },
      })
    );
  } catch (_e) {
    // Ignore event dispatch failure in non-browser env
  }
}

/**
 * Synchronize SEO when route changes
 */
export function updateRouteSeo(view, params = {}) {
  const origin = getBaseUrl();

  switch (view) {
    case "home":
      setPageSeo({
        title: `${SITE_NAME} - Physical Tape Vaults & Sovereign Community Streaming`,
        description:
          "Discover curated physical VHS-style video tapes, spin lo-fi audio on retro turntable decks, and explore sovereign community media vaults on RetroTape.",
        canonicalUrl: `${origin}/`,
        ogType: "website",
      });
      break;

    case "explore": {
      const q = params.query ? params.query.trim() : "";
      const tag = params.tag && params.tag !== "all" ? params.tag.trim() : "";
      let title = `Explore Analog Tapes & Archives - ${SITE_NAME}`;
      let desc =
        "Browse the RetroTape analog media catalog by tags, vintage filters, and community vaults. Watch authentic CRT video streams and listen to tape mixtapes.";

      if (q) {
        title = `Search: "${q}" - Tape Archive - ${SITE_NAME}`;
        desc = `Search results for "${q}" across sovereign community vaults, VHS analog tapes, and audio recordings on RetroTape.`;
      } else if (tag) {
        title = `#${tag} Tapes & Records - ${SITE_NAME}`;
        desc = `Catalogued media tapes tagged #${tag} in sovereign community archives on RetroTape.`;
      }

      setPageSeo({
        title,
        description: desc,
        canonicalUrl: `${origin}/explore`,
        ogType: "website",
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "name": title,
          "description": desc,
          "url": `${origin}/explore`,
          "isPartOf": {
            "@type": "WebSite",
            "name": SITE_NAME,
            "url": origin
          }
        }
      });
      break;
    }

    case "watch":
      // Note: renderWatchView updates with video metadata once fetched
      setPageSeo({
        title: `Watch Video Stream - ${SITE_NAME}`,
        description:
          "Stream physical VHS-textured analog video tapes and turntable audio discs on RetroTape sovereign community archives.",
        canonicalUrl: params.videoId ? `${origin}/watch/${encodeURIComponent(params.videoId)}` : `${origin}/`,
        ogType: "video.other",
      });
      break;

    case "community":
      setPageSeo({
        title: `Community Whispers & Signals - ${SITE_NAME}`,
        description:
          "Transmit and read Cyber Whisper signals, community announcements, and micro-broadcasts within sovereign archives on RetroTape.",
        canonicalUrl: `${origin}/community`,
        ogType: "website",
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "DiscussionForumPosting",
          "headline": "RetroTape Sovereign Community Feed",
          "description": "Live micro-signals and tape whispers within sovereign archives on RetroTape.",
          "url": `${origin}/community`
        }
      });
      break;

    case "playlists":
      setPageSeo({
        title: `Playlists & Analog Mixtapes - ${SITE_NAME}`,
        description:
          "Assemble and listen to custom tape vaults, mixtape compilations, and physical video playlists on RetroTape.",
        canonicalUrl: `${origin}/playlists`,
        ogType: "website",
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "name": `Playlists & Vaults - ${SITE_NAME}`,
          "description": "Curated analog video and audio playlists.",
          "url": `${origin}/playlists`
        }
      });
      break;

    case "channel":
      if (params.username) {
        setPageSeo({
          title: `@${params.username} - Creator Channel - ${SITE_NAME}`,
          description: `Watch sovereign analog tapes and broadcasts published by @${params.username} on RetroTape.`,
          canonicalUrl: `${origin}/channel/${encodeURIComponent(params.username)}`,
          ogType: "profile",
        });
      } else {
        setPageSeo({
          title: `Creator Channel - ${SITE_NAME}`,
          description: `Explore creator profiles and sovereign tape collections on ${SITE_NAME}.`,
          canonicalUrl: `${origin}/`,
        });
      }
      break;

    case "dashboard":
      // Creator Studio is private to the creator -> noindex
      setPageSeo({
        title: `Creator Studio - ${SITE_NAME}`,
        description: "Manage sovereign tapes, analytics, telemetry, and vault uploads.",
        noindex: true,
      });
      break;

    case "community-admin":
      // Admin dashboard is private -> noindex
      setPageSeo({
        title: `Community Administration - ${SITE_NAME}`,
        description: "Manage sovereign community membership, rules, and privacy settings.",
        noindex: true,
      });
      break;

    case "library":
      // User library / history is private -> noindex
      setPageSeo({
        title: `Your Tape Library & History - ${SITE_NAME}`,
        description: "Access your saved tapes, watch later queue, and watch history on RetroTape.",
        noindex: true,
      });
      break;

    default:
      setPageSeo();
      break;
  }
}

/**
 * Update rich SEO and Schema.org VideoObject when a video is loaded in WatchView
 */
export function updateVideoSeo(video) {
  if (!video) return;

  const origin = getBaseUrl();
  const videoId = video._id || video.id;
  const canonicalUrl = `${origin}/watch/${encodeURIComponent(videoId)}`;
  const title = `${video.title || "Untitled Tape"} - ${SITE_NAME}`;
  const rawDesc = video.description || "";
  const cleanDesc = rawDesc
    ? rawDesc.replace(/\s+/g, " ").trim().slice(0, 160)
    : `Watch "${video.title || "this stream"}" on RetroTape. Authentic analog tape playback with CRT scanlines and lo-fi turntable decks.`;

  const owner = video.owner || {};
  const ownerName = owner.fullName || owner.username || "Creator";
  const ownerUrl = owner.username ? `${origin}/channel/${encodeURIComponent(owner.username)}` : origin;

  const thumbnail = video.thumbnail || `${origin}/og-preview.svg`;
  const fileExt = (video.videoFile || "").split("?")[0].toLowerCase();
  const isVideoFile = /\.(mp4|webm|mov|mkv|avi|m4v|3gp|flv|wmv)$/i.test(fileExt);
  const isSong = !isVideoFile && Boolean(video.isSong || video.mediaType === "audio");
  const durationIso = formatIsoDuration(video.duration);
  const uploadDate = video.createdAt ? new Date(video.createdAt).toISOString() : new Date().toISOString();

  // Build Schema.org VideoObject / AudioObject
  const schemaType = isSong ? "AudioObject" : "VideoObject";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": schemaType,
    "name": video.title,
    "description": cleanDesc,
    "thumbnailUrl": [ensureAbsoluteUrl(thumbnail)],
    "uploadDate": uploadDate,
    "duration": durationIso,
    "contentUrl": video.videoFile ? ensureAbsoluteUrl(video.videoFile) : canonicalUrl,
    "embedUrl": canonicalUrl,
    "author": {
      "@type": "Person",
      "name": ownerName,
      "url": ownerUrl
    },
    "publisher": {
      "@type": "Organization",
      "name": SITE_NAME,
      "logo": {
        "@type": "ImageObject",
        "url": `${origin}/og-preview.svg`
      }
    },
    "interactionStatistic": [
      {
        "@type": "InteractionCounter",
        "interactionType": { "@type": "WatchAction" },
        "userInteractionCount": Number(video.views) || 0
      }
    ]
  };

  setPageSeo({
    title,
    description: cleanDesc,
    keywords: `${video.title}, ${ownerName}, retrotape, analog tape, vhs video, ${video.tag || "media"}`,
    canonicalUrl,
    ogType: isSong ? "music.song" : "video.other",
    ogImage: thumbnail,
    ogImageAlt: `${video.title} on ${SITE_NAME}`,
    jsonLd,
  });
}

/**
 * Update rich SEO and Schema.org ProfilePage when a channel is loaded in ChannelView
 */
export function updateChannelSeo(channel, tapesCount = 0) {
  if (!channel) return;

  const origin = getBaseUrl();
  const username = channel.username || "user";
  const displayName = channel.fullName || username;
  const canonicalUrl = `${origin}/channel/${encodeURIComponent(username)}`;
  const title = `${displayName} (@${username}) - ${SITE_NAME} Creator Channel`;
  const desc = `Explore ${tapesCount} analog video tapes, retro playlists, and sovereign broadcasts by @${username} on RetroTape.`;
  const avatar = channel.avatar || channel.coverImage || `${origin}/og-preview.svg`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "name": `${displayName} (@${username})`,
    "description": desc,
    "url": canonicalUrl,
    "mainEntity": {
      "@type": "Person",
      "name": displayName,
      "alternateName": `@${username}`,
      "image": ensureAbsoluteUrl(avatar),
      "url": canonicalUrl,
      "agentInteractionStatistic": {
        "@type": "InteractionCounter",
        "interactionType": { "@type": "WriteAction" },
        "userInteractionCount": tapesCount
      }
    }
  };

  setPageSeo({
    title,
    description: desc,
    keywords: `${displayName}, @${username}, creator channel, retrotape, tape archive, vhs stream`,
    canonicalUrl,
    ogType: "profile",
    ogImage: avatar,
    ogImageAlt: `@${username}'s Profile on ${SITE_NAME}`,
    jsonLd,
  });
}
