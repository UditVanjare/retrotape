// Global Reactive State Store

import { api } from "../api/client.js";

class Store {
  constructor() {
    this.state = {
      currentUser: JSON.parse(localStorage.getItem("currentUser") || "null"),
      isAuthenticated: Boolean(localStorage.getItem("accessToken")),
      activeView: "home", // "home" | "explore" | "watch" | "community" | "playlists" | "dashboard" | "channel" | "library"
      activeVideoId: null,
      activeChannelUsername: null,
      activePlaylistId: null,
      searchQuery: "",
      activeTag: "all",
      categoryFilter: "all",
      isBackendHealthy: false,
      userPlaylists: [],
      activeCommunity: localStorage.getItem("accessToken") ? JSON.parse(localStorage.getItem("activeCommunity") || "null") : null,
      activeCommunityId: localStorage.getItem("accessToken") ? localStorage.getItem("activeCommunityId") || null : null,
      userCommunities: [],
    };

    this.listeners = new Set();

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
      this.loadUserCommunities();
    } else {
      localStorage.removeItem("currentUser");
      this.state.userCommunities = [];
      this.setActiveCommunity(null);
    }
    this.notify();
  }

  setActiveCommunity(community) {
    this.state.activeCommunity = community;
    this.state.activeCommunityId = community?._id || null;
    this.state.activeTag = "all";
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
      localStorage.removeItem("activeCommunity");
      localStorage.removeItem("activeCommunityId");
      this.notify();
      return;
    }
    try {
      const comms = await api.getUserCommunities();
      this.state.userCommunities = comms || [];
      if (this.state.userCommunities.length > 0) {
        const found = (comms || []).find((c) => c._id === this.state.activeCommunityId);
        if (found) {
          this.state.activeCommunity = found;
          localStorage.setItem("activeCommunity", JSON.stringify(found));
        } else {
          // Select the first joined community
          this.setActiveCommunity(this.state.userCommunities[0]);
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

  async initSession() {
    // Ping healthcheck
    try {
      const health = await api.checkHealth();
      this.setBackendHealthy(health.status === "ok");
    } catch (e) {
      this.setBackendHealthy(false);
    }

    // Refresh current user if token exists
    if (localStorage.getItem("accessToken")) {
      try {
        const user = await api.getCurrentUser();
        this.setUser(user);
        // Load user's playlists
        if (user?._id) {
          this.loadPlaylists();
        }
      } catch (err) {
        console.warn("Failed to fetch current user session:", err.message);
        this.setUser(null);
      }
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
