// RetroTape Client-Side Router
// Provides HTML5 History API navigation, URL parsing, and state synchronization

class Router {
  constructor() {
    this.store = null;
    this.isListening = false;
  }

  init(storeInstance) {
    this.store = storeInstance;
    this.store.setRouter(this);

    if (!this.isListening) {
      this.isListening = true;

      // Handle browser back and forward navigation
      window.addEventListener("popstate", () => {
        this.handleLocationChange(false);
      });

      // Intercept local <a> tag clicks for seamless single-page navigation
      document.addEventListener("click", (e) => {
        const link = e.target.closest("a");
        if (!link) return;

        // Ignore modified clicks (cmd, ctrl, shift, alt) or links opening in new tab
        if (
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          link.target === "_blank" ||
          link.hasAttribute("download")
        ) {
          return;
        }

        const href = link.getAttribute("href");
        if (!href) return;

        // Ignore empty hashes or special protocols
        if (
          href === "#" ||
          href.startsWith("javascript:") ||
          href.startsWith("mailto:") ||
          href.startsWith("tel:")
        ) {
          return;
        }

        // Check if internal link
        const isInternal =
          href.startsWith("/") ||
          href.startsWith("./") ||
          href.startsWith(window.location.origin);

        if (isInternal) {
          e.preventDefault();
          const targetPath = href.startsWith(window.location.origin)
            ? href.replace(window.location.origin, "")
            : href;
          this.navigate(targetPath);
        }
      });
    }

    // Parse the initial URL route and update store
    this.handleLocationChange(false);
  }

  /**
   * Parse a URL path and query string into a view name and params object
   */
  parseUrl(pathname = window.location.pathname, search = window.location.search) {
    const rawPath = pathname.replace(/\/+$/, "") || "/";
    const sp = new URLSearchParams(search);

    // 1. Home
    if (rawPath === "/" || rawPath === "/home") {
      return { view: "home", params: { videoId: null, query: "", tag: "all" } };
    }

    // 2. Explore (/explore?q=...&tag=...)
    if (rawPath === "/explore") {
      const query = sp.get("q") || sp.get("search") || "";
      const tag = sp.get("tag") || "all";
      return { view: "explore", params: { query, tag, videoId: null } };
    }

    // 3. Watch Video (/watch/:videoId or /watch?v=:videoId)
    if (rawPath.startsWith("/watch")) {
      const parts = rawPath.split("/").filter(Boolean);
      const videoId =
        (parts.length > 1 ? decodeURIComponent(parts[1]) : null) ||
        sp.get("v") ||
        sp.get("videoId");

      if (videoId) {
        return { view: "watch", params: { videoId } };
      }
      return { view: "explore", params: {} };
    }

    // 4. Community (/community or /tweets)
    if (rawPath === "/community" || rawPath === "/tweets") {
      return { view: "community", params: { videoId: null } };
    }

    // 5. Subscriptions (/subscriptions or /subscribed) -> redirect to library
    if (rawPath === "/subscriptions" || rawPath === "/subscribed") {
      return { view: "library", params: { videoId: null } };
    }

    // 6. Playlists (/playlists or /playlists/:id or /playlists?id=...)
    if (rawPath.startsWith("/playlists")) {
      const parts = rawPath.split("/").filter(Boolean);
      const playlistId =
        (parts.length > 1 ? decodeURIComponent(parts[1]) : null) || sp.get("id");
      return { view: "playlists", params: { playlistId, videoId: null } };
    }

    // 7. Creator Studio (/dashboard or /studio)
    if (rawPath === "/dashboard" || rawPath === "/studio") {
      return { view: "dashboard", params: { videoId: null } };
    }

    // 8. Channel Profile (/channel/:username, /c/:username, /@:username)
    if (rawPath.startsWith("/channel/") || rawPath.startsWith("/c/")) {
      const parts = rawPath.split("/").filter(Boolean);
      const username = parts.length > 1 ? decodeURIComponent(parts[1]) : "";
      if (username) {
        return { view: "channel", params: { username, videoId: null } };
      }
      return { view: "home", params: {} };
    }
    if (rawPath.startsWith("/@")) {
      const username = decodeURIComponent(rawPath.slice(2));
      if (username) {
        return { view: "channel", params: { username, videoId: null } };
      }
      return { view: "home", params: {} };
    }

    // 9. Library (/library or /history)
    if (rawPath === "/library" || rawPath === "/history") {
      return { view: "library", params: { videoId: null } };
    }

    // 10. Community Admin (/community-admin)
    if (rawPath === "/community-admin") {
      return { view: "community-admin", params: {} };
    }

    // 11. Join via Invite Link (/join/:inviteCode)
    if (rawPath.startsWith("/join/")) {
      const parts = rawPath.split("/").filter(Boolean);
      const inviteCode = parts.length > 1 ? decodeURIComponent(parts[1]) : "";
      return { view: "community", params: { inviteCode } };
    }

    // Default Fallback
    return { view: "home", params: { videoId: null, query: "", tag: "all" } };
  }

  /**
   * Convert view name and parameters into a canonical URL path
   */
  buildUrl(view, params = {}) {
    switch (view) {
      case "home":
        return "/";

      case "community-admin":
        return "/community-admin";

      case "explore": {
        const sp = new URLSearchParams();
        if (params.query) sp.set("q", params.query);
        if (params.tag && params.tag !== "all") sp.set("tag", params.tag);
        const qs = sp.toString();
        return qs ? `/explore?${qs}` : "/explore";
      }

      case "watch":
        return params.videoId ? `/watch/${encodeURIComponent(params.videoId)}` : "/";

      case "community":
        return "/community";

      case "subscriptions":
        return "/library";

      case "playlists":
        return params.playlistId
          ? `/playlists?id=${encodeURIComponent(params.playlistId)}`
          : "/playlists";

      case "dashboard":
        return "/dashboard";

      case "channel":
        return params.username
          ? `/channel/${encodeURIComponent(params.username)}`
          : "/";

      case "library":
        return "/library";

      default:
        return "/";
    }
  }

  /**
   * Update browser document title based on the active route
   */
  updateDocumentTitle(view, params = {}) {
    const brand = "RetroTape";
    let title = brand;
    switch (view) {
      case "home":
        title = `${brand} - Physical Tape Vaults & Community Streaming`;
        break;
      case "explore":
        if (params.query) {
          title = `Search: "${params.query}" - ${brand}`;
        } else if (params.tag && params.tag !== "all") {
          title = `#${params.tag} Videos - ${brand}`;
        } else {
          title = `Explore Videos - ${brand}`;
        }
        break;
      case "watch":
        title = `Watch Video - ${brand}`;
        break;
      case "community":
        title = `Community Feed - ${brand}`;
        break;
      case "subscriptions":
        title = `Subscribed Channels - ${brand}`;
        break;
      case "playlists":
        title = `Playlists & Vaults - ${brand}`;
        break;
      case "dashboard":
        title = `Creator Studio - ${brand}`;
        break;
      case "channel":
        title = params.username ? `@${params.username} - ${brand}` : `Creator Channel - ${brand}`;
        break;
      case "library":
        title = `Your Library - ${brand}`;
        break;
    }
    document.title = title;
  }

  /**
   * Navigate programmatically to a URL
   */
  navigate(url, { replace = false } = {}) {
    try {
      const parsedUrl = new URL(url, window.location.origin);
      const { view, params } = this.parseUrl(parsedUrl.pathname, parsedUrl.search);

      const targetPath = this.buildUrl(view, params);
      const currentPath = window.location.pathname + window.location.search;

      if (targetPath !== currentPath) {
        if (replace) {
          window.history.replaceState({ view, params }, "", targetPath);
        } else {
          window.history.pushState({ view, params }, "", targetPath);
        }
      }

      this.updateDocumentTitle(view, params);

      if (this.store) {
        this.store.setView(view, params, { updateUrl: false });
      }
    } catch (e) {
      console.warn("Router navigation error:", e);
    }
  }

  /**
   * Sync the browser URL when state is updated directly via store.setView
   */
  syncUrlFromState(state) {
    if (!state) return;
    const view = state.activeView;
    const params = {
      videoId: state.activeVideoId,
      username: state.activeChannelUsername,
      playlistId: state.activePlaylistId,
      query: state.searchQuery,
      tag: state.activeTag,
      category: state.categoryFilter,
    };

    const targetUrl = this.buildUrl(view, params);
    const currentUrl = window.location.pathname + window.location.search;

    if (targetUrl !== currentUrl) {
      window.history.pushState({ view, params }, "", targetUrl);
    }

    this.updateDocumentTitle(view, params);
  }

  /**
   * Handle changes to window.location (initial load or popstate)
   */
  handleLocationChange(updateUrl = false) {
    const { view, params } = this.parseUrl(window.location.pathname, window.location.search);
    this.updateDocumentTitle(view, params);
    if (this.store) {
      this.store.setView(view, params, { updateUrl });
    }
  }
}

export const router = new Router();
export function initRouter(storeInstance) {
  router.init(storeInstance);
  return router;
}
