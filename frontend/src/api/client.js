// API Client for RetroTape Backend (Express + MongoDB)


const API_BASE = import.meta.env.VITE_API_URL || "";
const BASE_URL = API_BASE ? `${API_BASE.replace(/\/$/, "")}/api/v1` : "/api/v1";


class ApiClient {
  constructor() {
    this.accessToken = localStorage.getItem("accessToken") || null;
    this.refreshToken = localStorage.getItem("refreshToken") || null;
    this.isRefreshing = false;
    this.refreshSubscribers = [];
  }

  setTokens(accessToken, refreshToken) {
    this.accessToken = accessToken;
    if (accessToken) {
      localStorage.setItem("accessToken", accessToken);
    } else {
      localStorage.removeItem("accessToken");
    }

    if (refreshToken) {
      this.refreshToken = refreshToken;
      localStorage.setItem("refreshToken", refreshToken);
    } else if (refreshToken === null) {
      this.refreshToken = null;
      localStorage.removeItem("refreshToken");
    }
  }

  clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("currentUser");
  }

  onRefreshed(token) {
    this.refreshSubscribers.forEach((callback) => callback(token));
    this.refreshSubscribers = [];
  }

  addRefreshSubscriber(callback) {
    this.refreshSubscribers.push(callback);
  }

  async request(endpoint, options = {}, isRetry = false) {
    const url = endpoint.startsWith("http") ? endpoint : `${BASE_URL}${endpoint}`;
    const headers = { ...options.headers };

    if (this.accessToken && !headers["Authorization"]) {
      headers["Authorization"] = `Bearer ${this.accessToken}`;
    }

    // Don't set Content-Type for FormData (browser sets boundary automatically)
    let body = options.body;
    if (!(body instanceof FormData)) {
      if (!headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
      }
      if (body && typeof body === "object") {
        body = JSON.stringify(body);
      }
    }

    try {
      const response = await fetch(url, {
        ...options,
        body,
        headers,
        credentials: "include", // send cookies if present
      });

      // Handle 401 Unauthorized (attempt token refresh)
      if (response.status === 401 && !isRetry && !endpoint.includes("/login") && !endpoint.includes("/register") && !endpoint.includes("/refresh-token")) {
        if (!this.isRefreshing) {
          this.isRefreshing = true;
          try {
            const newTokens = await this.refreshTokens();
            this.isRefreshing = false;
            this.onRefreshed(newTokens.accessToken);
            return this.request(endpoint, options, true);
          } catch (refreshErr) {
            this.isRefreshing = false;
            this.clearTokens();
            window.dispatchEvent(new CustomEvent("auth:logout"));
            throw new Error("Session expired. Please log in again.");
          }
        } else {
          return new Promise((resolve, reject) => {
            this.addRefreshSubscriber(async (token) => {
              try {
                const res = await this.request(endpoint, options, true);
                resolve(res);
              } catch (err) {
                reject(err);
              }
            });
          });
        }
      }

      const contentType = response.headers.get("content-type");
      let data = null;
      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        data = { message: text };
      }

      if (!response.ok) {
        const errorMessage = data?.message || data?.errors?.[0] || `Request failed with status ${response.status}`;
        const error = new Error(errorMessage);
        error.status = response.status;
        error.data = data;
        throw error;
      }

      return data;
    } catch (error) {
      if (error.message === "Failed to fetch" || error.name === "TypeError") {
        const netErr = new Error("Unable to connect to server. Please check your network or ensure backend is running.");
        netErr.status = 0;
        netErr.isNetworkError = true;
        throw netErr;
      }
      throw error;
    }
  }

  // Auth Endpoints
  async register(formData) {
    const res = await this.request("/users/register", {
      method: "POST",
      body: formData,
    });
    return res;
  }

  async login(credentials) {
    const res = await this.request("/users/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    if (res.data?.accessToken) {
      this.setTokens(res.data.accessToken, res.data.refreshToken);
      localStorage.setItem("currentUser", JSON.stringify(res.data.user));
    }
    return res;
  }

  async logout() {
    try {
      await this.request("/users/logout", { method: "POST" });
    } catch (e) {
      console.warn("Logout request error:", e);
    } finally {
      this.clearTokens();
    }
  }

  async refreshTokens() {
    const currentRefreshToken = this.refreshToken || localStorage.getItem("refreshToken");
    const res = await this.request("/users/refresh-token", {
      method: "POST",
      body: JSON.stringify({ refreshToken: currentRefreshToken }),
    });
    if (res.data?.accessToken) {
      this.setTokens(res.data.accessToken, res.data.refreshToken);
    }
    return res.data;
  }

  async getCurrentUser() {
    const res = await this.request("/users/get-current-user");
    if (res.data) {
      localStorage.setItem("currentUser", JSON.stringify(res.data));
    }
    return res.data;
  }

  async updateAccount(data) {
    return (await this.request("/users/update-account", {
      method: "PATCH",
      body: JSON.stringify(data),
    })).data;
  }

  async changePassword(oldPassword, newPassword) {
    return await this.request("/users/change-current-password", {
      method: "POST",
      body: JSON.stringify({ oldPassword, newPassword }),
    });
  }

  async updateAvatar(avatarFile) {
    const fd = new FormData();
    fd.append("avatar", avatarFile);
    return (await this.request("/users/update-user-avatar", {
      method: "PATCH",
      body: fd,
    })).data;
  }

  async updateCoverImage(coverImageFile) {
    const fd = new FormData();
    fd.append("coverImage", coverImageFile);
    return (await this.request("/users/update-user-cover-image", {
      method: "PATCH",
      body: fd,
    })).data;
  }

  async getChannelProfile(username) {
    return (await this.request(`/users/c/${encodeURIComponent(username)}`)).data;
  }

  async getWatchHistory(communityId = null) {
    let url = "/users/history";
    if (communityId !== null && communityId !== undefined) {
      url += `?communityId=${encodeURIComponent(communityId)}`;
    }
    return (await this.request(url)).data;
  }

  async clearWatchHistory() {
    return (await this.request("/users/history", { method: "DELETE" })).data;
  }

  async removeFromWatchHistory(videoId) {
    return (await this.request(`/users/history/${videoId}`, { method: "DELETE" })).data;
  }

  // Video Endpoints
  async getAllVideos({ page = 1, limit = 12, query = "", sortBy = "createdAt", sortType = "desc", userId = "", tag = "", mediaType = "", communityId = undefined } = {}) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      sortBy,
      sortType,
    });
    if (query) params.append("query", query);
    if (userId) params.append("userId", userId);
    if (tag) params.append("tag", tag);
    if (mediaType) params.append("mediaType", mediaType);
    if (communityId !== undefined && communityId !== null && communityId !== "null") {
      params.append("communityId", communityId);
    } else if (communityId === null || communityId === "null" || communityId === "global") {
      params.append("communityId", "null");
    }

    return (await this.request(`/videos?${params.toString()}`)).data;
  }

  async getPopularTags(communityId = undefined) {
    let url = "/videos/tags/popular";
    if (communityId && communityId !== "null" && communityId !== "global") {
      url += `?communityId=${encodeURIComponent(communityId)}`;
    } else if (communityId === null || communityId === "null") {
      url += `?communityId=null`;
    }
    return (await this.request(url)).data;
  }

  async getVideoById(videoId) {
    return (await this.request(`/videos/${videoId}`)).data;
  }

  async publishVideo(formData) {
    return (await this.request("/videos", {
      method: "POST",
      body: formData,
    })).data;
  }

  async updateVideo(videoId, { title, description, thumbnailFile, tags }) {
    let body;
    if (thumbnailFile) {
      const fd = new FormData();
      if (title) fd.append("title", title);
      if (description) fd.append("description", description);
      if (tags) fd.append("tags", Array.isArray(tags) ? tags.join(",") : tags);
      fd.append("thumbnail", thumbnailFile);
      body = fd;
    } else {
      body = JSON.stringify({ title, description, tags });
    }

    return (await this.request(`/videos/${videoId}`, {
      method: "PATCH",
      body,
    })).data;
  }

  async deleteVideo(videoId) {
    return await this.request(`/videos/${videoId}`, {
      method: "DELETE",
    });
  }

  async togglePublishStatus(videoId) {
    return (await this.request(`/videos/toggle/publish/${videoId}`, {
      method: "PATCH",
    })).data;
  }

  // Comments Endpoints
  async getVideoComments(videoId, page = 1, limit = 10) {
    return (await this.request(`/comments/${videoId}?page=${page}&limit=${limit}`)).data;
  }

  async addComment(videoId, content) {
    return (await this.request(`/comments/${videoId}`, {
      method: "POST",
      body: JSON.stringify({ content }),
    })).data;
  }

  async updateComment(commentId, content) {
    return (await this.request(`/comments/c/${commentId}`, {
      method: "PATCH",
      body: JSON.stringify({ content }),
    })).data;
  }

  async deleteComment(commentId) {
    return await this.request(`/comments/c/${commentId}`, {
      method: "DELETE",
    });
  }

  // Likes Endpoints
  async toggleVideoLike(videoId) {
    return (await this.request(`/likes/toggle/v/${videoId}`, { method: "POST" })).data;
  }

  async toggleCommentLike(commentId) {
    return (await this.request(`/likes/toggle/c/${commentId}`, { method: "POST" })).data;
  }

  async toggleTweetLike(tweetId) {
    return (await this.request(`/likes/toggle/t/${tweetId}`, { method: "POST" })).data;
  }

  async getLikedVideos(communityId = null) {
    let url = "/likes/videos";
    if (communityId !== null && communityId !== undefined) {
      url += `?communityId=${encodeURIComponent(communityId)}`;
    }
    return (await this.request(url)).data;
  }

  // Playlists Endpoints
  async createPlaylist(name, description = "") {
    return (await this.request("/playlists", {
      method: "POST",
      body: JSON.stringify({ name, description }),
    })).data;
  }

  async getUserPlaylists(userId) {
    return (await this.request(`/playlists/user/${userId}`)).data;
  }

  async getPlaylistById(playlistId) {
    return (await this.request(`/playlists/${playlistId}`)).data;
  }

  async addVideoToPlaylist(videoId, playlistId) {
    return (await this.request(`/playlists/add/${videoId}/${playlistId}`, {
      method: "PATCH",
    })).data;
  }

  async removeVideoFromPlaylist(videoId, playlistId) {
    return (await this.request(`/playlists/remove/${videoId}/${playlistId}`, {
      method: "PATCH",
    })).data;
  }

  async updatePlaylist(playlistId, name, description) {
    return (await this.request(`/playlists/${playlistId}`, {
      method: "PATCH",
      body: JSON.stringify({ name, description }),
    })).data;
  }

  async deletePlaylist(playlistId) {
    return await this.request(`/playlists/${playlistId}`, {
      method: "DELETE",
    });
  }

  // Subscriptions Endpoints
  async toggleSubscription(channelId) {
    return (await this.request(`/subscriptions/c/${channelId}`, {
      method: "POST",
    })).data;
  }

  async getChannelSubscribers(channelId, page = 1, limit = 20) {
    return (await this.request(`/subscriptions/c/${channelId}?page=${page}&limit=${limit}`)).data;
  }

  async getSubscribedChannels(subscriberId, page = 1, limit = 20) {
    return (await this.request(`/subscriptions/u/${subscriberId}?page=${page}&limit=${limit}`)).data;
  }

    // Tweets Endpoints
  async createTweet(content, communityId = null) {
    const payload = { content };
    if (communityId) payload.communityId = communityId;
    return (await this.request("/tweets", {
      method: "POST",
      body: JSON.stringify(payload),
    })).data;
  }

  async getAllTweets(page = 1, limit = 30, communityId = null) {
    let url = `/tweets?page=${page}&limit=${limit}`;
    if (communityId && communityId !== "null" && communityId !== "global") {
      url += `&communityId=${encodeURIComponent(communityId)}`;
    } else {
      url += `&communityId=null`;
    }
    return (await this.request(url)).data;
  }

  async getUserTweets(userId, page = 1, limit = 20, communityId = null) {
    let url = `/tweets/user/${userId}?page=${page}&limit=${limit}`;
    if (communityId && communityId !== "null" && communityId !== "global") {
      url += `&communityId=${encodeURIComponent(communityId)}`;
    } else if (communityId !== "all") {
      url += `&communityId=null`;
    }
    return (await this.request(url)).data;
  }

  async updateTweet(tweetId, content) {
    return (await this.request(`/tweets/${tweetId}`, {
      method: "PATCH",
      body: JSON.stringify({ content }),
    })).data;
  }

  async deleteTweet(tweetId) {
    return await this.request(`/tweets/${tweetId}`, {
      method: "DELETE",
    });
  }

  // Communities Endpoints
  async createCommunity(formData) {
    return (await this.request("/communities", {
      method: "POST",
      body: formData,
    })).data;
  }

  async getUserCommunities() {
    return (await this.request("/communities/user")).data;
  }

  async getAllCommunities(q = "") {
    const url = q ? `/communities?q=${encodeURIComponent(q)}` : "/communities";
    return (await this.request(url)).data;
  }

  async getCommunityById(communityId) {
    return (await this.request(`/communities/${communityId}`)).data;
  }

  async joinCommunity(communityId) {
    return (await this.request(`/communities/${communityId}/join`, {
      method: "POST",
    })).data;
  }

  async joinCommunityByInvite(inviteCode) {
    return (await this.request(`/communities/invite/${encodeURIComponent(inviteCode)}`, {
      method: "POST",
    })).data;
  }

  async getCommunityRequests(communityId) {
    return (await this.request(`/communities/${communityId}/requests`)).data;
  }

  async handleCommunityRequest(communityId, requestId, action) {
    return (await this.request(`/communities/${communityId}/requests`, {
      method: "POST",
      body: JSON.stringify({ requestId, action }),
    })).data;
  }

  async getCommunityMembers(communityId) {
    return (await this.request(`/communities/${communityId}/members`)).data;
  }

  async removeCommunityMember(communityId, userId) {
    return (await this.request(`/communities/${communityId}/members/${userId}`, {
      method: "DELETE",
    })).data;
  }

  async updateCommunity(communityId, formData) {
    return (await this.request(`/communities/${communityId}`, {
      method: "PATCH",
      body: formData,
    })).data;
  }

  async updateCommunityTagBar(communityId, tagBarConfig) {
    return (await this.request(`/communities/${communityId}`, {
      method: "PATCH",
      body: { tagBarConfig },
    })).data;
  }

  async deleteCommunity(communityId) {
    return await this.request(`/communities/${communityId}`, {
      method: "DELETE",
    });
  }

  // Dashboard Endpoints
  async getChannelStats(communityId = null) {
    let url = "/dashboard/stats";
    if (communityId && communityId !== "null" && communityId !== "global") {
      url += `?communityId=${encodeURIComponent(communityId)}`;
    } else if (communityId !== "all") {
      url += `?communityId=null`;
    }
    return (await this.request(url)).data;
  }

  async getChannelVideos(page = 1, limit = 20, communityId = null) {
    let url = `/dashboard/videos?page=${page}&limit=${limit}`;
    if (communityId && communityId !== "null" && communityId !== "global") {
      url += `&communityId=${encodeURIComponent(communityId)}`;
    } else if (communityId !== "all") {
      url += `&communityId=null`;
    }
    return (await this.request(url)).data;
  }

  // Healthcheck Endpoint
  async checkHealth() {
    return (await this.request("/healthcheck")).data;
  }
}

export const api = new ApiClient();
