// Global Reactive State Store (Optimized with Parallel Prefetching & Local Cache)

import { api } from "../api/client.js";

class Store {
  constructor() {
    const savedUser = JSON.parse(localStorage.getItem("currentUser") || "null");
    const savedComms = JSON.parse(localStorage.getItem("userCommunities") || "[]");
    const savedActiveComm = JSON.parse(localStorage.getItem("activeCommunity") || "null");

    this.state = {
      currentUser: savedUser,
      isAuthenticated: Boolean(localStorage.getItem("accessToken")),
      activeView: "home", // "home" | "explore" | "watch" | "community" | "playlists" | "dashboard" | "channel" | "library"
      activeVideoId: null,
      activeChannelUsername: null,
      activePlaylistId: null,
      searchQuery: "",
      activeTag: "all",
      categoryFilter: "all",
      isBackendHealthy: true,
      userPlaylists: [],
      activeCommunity: savedActiveComm,
      activeCommunityId: localStorage.getItem("activeCommunityId") || (savedActiveComm?._id || null),
      userCommunities: savedComms,
      isOffline: !navigator.onLine,
    };

    this.listeners = new Set();

    // Listen for online/offline connectivity changes
    window.addEventListener("online", () => {
      this.state.isOffline = false;
      this.notify();
      this.initSession();
    });

    window.addEventListener("offline", () => {
      this.state.isOffline = true;
      this.notify();
    });

    // Listen for global auth logout
    window.addEventListener("auth:logout", () => {
      this.setUser(null);
      this.setActiveCommunity(null);
      this.setView("home");
    });
  }

  getState() {
    return this.state;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  setUser(user) {
    this.state.currentUser = user;
    this.state.isAuthenticated = Boolean(user && localStorage.getItem("accessToken"));
    if (user) {
      localStorage.setItem("currentUser", JSON.stringify(user));
      // Load user communities & playlists concurrently
      Promise.all([
        this.loadUserCommunities(),
        this.loadPlaylists(),
      ]);
    } else {
      localStorage.removeItem("currentUser");
      localStorage.removeItem("userCommunities");
      localStorage.removeItem("activeCommunity");
      localStorage.removeItem("activeCommunityId");
      this.state.userCommunities = [];
      this.setActiveCommunity(null);
    }
    this.notify();
  }

  setActiveCommunity(community, targetView = null) {
    // 1. Force stop all active media playback across the page
    try {
      window.dispatchEvent(new CustomEvent("media:stop-all"));
      document.querySelectorAll("audio, video").forEach((el) => {
        try {
          el.pause();
          el.muted = true;
          el.currentTime = 0;
          el.removeAttribute("src");
          el.load();
        } catch (e) {}
      });
    } catch (e) {}

    this.state.activeCommunity = community;
    this.state.activeCommunityId = community?._id || null;
    this.state.activeTag = "all";

    // 2. If user was watching a tape or targetView is specified, atomically reset to home
    if (this.state.activeView === "watch" || targetView) {
      this.state.activeVideoId = null;
      this.state.activeView = targetView || "home";
      if (this.router) {
        this.router.syncUrlFromState(this.state);
      }
    }

    if (community) {
      localStorage.setItem("activeCommunity", JSON.stringify(community));
      localStorage.setItem("activeCommunityId", community._id);
    } else {
      localStorage.removeItem("activeCommunity");
      localStorage.removeItem("activeCommunityId");
    }
    this.notify();
    window.dispatchEvent(new CustomEvent("community:changed", { detail: community }));
  }

  async loadUserCommunities() {
    if (!this.state.isAuthenticated) {
      this.state.userCommunities = [];
      this.state.activeCommunity = null;
      this.state.activeCommunityId = null;
      localStorage.removeItem("userCommunities");
      localStorage.removeItem("activeCommunity");
      localStorage.removeItem("activeCommunityId");
      this.notify();
      return;
    }
    try {
      const comms = await api.getUserCommunities();
      const list = comms || [];
      this.state.userCommunities = list;
      localStorage.setItem("userCommunities", JSON.stringify(list));

      if (list.length > 0) {
        const found = list.find((c) => c._id === this.state.activeCommunityId);
        if (found) {
          this.state.activeCommunity = found;
          localStorage.setItem("activeCommunity", JSON.stringify(found));
        } else {
          // Select the first joined community
          this.setActiveCommunity(list[0]);
        }
      } else {
        // User has not joined any community yet
        this.setActiveCommunity(null);
      }
      this.notify();
    } catch (e) {
      console.warn("Could not load user communities:", e);
    }
  }

  setRouter(router) {
    this.router = router;
  }

  setView(view, params = {}, options = {}) {
    const { updateUrl = true } = options;

    // If navigating away from watch view, force-stop all audio and video playback
    if (this.state.activeView === "watch" && view !== "watch") {
      this.state.activeVideoId = null;
      try {
        window.dispatchEvent(new CustomEvent("media:stop-all"));
        document.querySelectorAll("audio, video").forEach((el) => {
          try {
            el.pause();
            el.muted = true;
            el.currentTime = 0;
            el.removeAttribute("src");
            el.load();
          } catch (e) {}
        });
      } catch (e) {}
    }

    this.state.activeView = view;
    if (params.videoId !== undefined) this.state.activeVideoId = params.videoId;
    if (params.username !== undefined) this.state.activeChannelUsername = params.username;
    if (params.playlistId !== undefined) this.state.activePlaylistId = params.playlistId;
    if (params.query !== undefined) this.state.searchQuery = params.query;
    if (params.tag !== undefined) this.state.activeTag = params.tag;
    if (params.category !== undefined) this.state.categoryFilter = params.category;
    
    // Scroll to top when view changes
    window.scrollTo({ top: 0, behavior: "smooth" });

    // Sync URL with router if available
    if (updateUrl && this.router) {
      this.router.syncUrlFromState(this.state);
    }

    this.notify();
  }

  setBackendHealthy(healthy) {
    if (this.state.isBackendHealthy !== healthy) {
      this.state.isBackendHealthy = healthy;
      this.notify();
    }
  }

  // Parallelized Session Initialization (Eliminates 4-stage waterfall)
  async initSession() {
    const hasToken = Boolean(localStorage.getItem("accessToken"));

    const tasks = [
      api.checkHealth().catch(() => ({ status: "error" })),
    ];

    if (hasToken) {
      tasks.push(
        api.getCurrentUser().catch((err) => {
          console.warn("Session token validation failed:", err.message);
          return { _sessionError: err };
        })
      );
      tasks.push(api.getUserCommunities().catch(() => null));
      if (this.state.currentUser?._id) {
        tasks.push(api.getUserPlaylists(this.state.currentUser._id).catch(() => null));
      }
    }

    // Execute concurrently
    const [healthRes, userRes, commsRes, playlistsRes] = await Promise.all(tasks);

    this.setBackendHealthy(healthRes?.status === "ok");

    if (hasToken) {
      if (userRes && !userRes._sessionError) {
        this.state.currentUser = userRes;
        this.state.isAuthenticated = true;
        this.state.isOffline = false;
        localStorage.setItem("currentUser", JSON.stringify(userRes));
      } else if (userRes?._sessionError) {
        const err = userRes._sessionError;
        // If it's a network disconnection / offline error, preserve the session!
        if (err.status === 0 || err.isNetworkError || !navigator.onLine) {
          console.warn("Offline/Network issue during session init; keeping cached session.");
          this.state.isOffline = true;
        } else if (err.status === 401 || err.status === 403) {
          // Token is genuinely invalid or expired
          this.setUser(null);
          return;
        }
      }

      if (commsRes && Array.isArray(commsRes)) {
        this.state.userCommunities = commsRes;
        localStorage.setItem("userCommunities", JSON.stringify(commsRes));
        if (commsRes.length > 0) {
          const found = commsRes.find((c) => c._id === this.state.activeCommunityId);
          if (found) {
            this.state.activeCommunity = found;
          } else {
            this.setActiveCommunity(commsRes[0]);
          }
        } else {
          this.setActiveCommunity(null);
        }
      }

      if (playlistsRes && Array.isArray(playlistsRes)) {
        this.state.userPlaylists = playlistsRes;
      }

      this.notify();
    }
  }

  async loadPlaylists() {
    if (!this.state.currentUser?._id) return;
    try {
      const playlists = await api.getUserPlaylists(this.state.currentUser._id);
      this.state.userPlaylists = playlists || [];
      this.notify();
    } catch (e) {
      console.warn("Could not load user playlists:", e);
    }
  }
}

export const store = new Store();
