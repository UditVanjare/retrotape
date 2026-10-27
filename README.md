# 📼 RetroTape

> **Authentic physical-analog tape vaults, sovereign community archives, video streaming, and retro turntable decks.**

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5.2-blue.svg)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-brightgreen.svg)](https://mongoosejs.com/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF.svg)](https://vitejs.dev/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Media%20CDN-3448C5.svg)](https://cloudinary.com/)
[![License](https://img.shields.io/badge/License-ISC-orange.svg)](#license)

---

## 📖 Overview

**RetroTape** is a full-stack, production-grade video streaming and sovereign community platform inspired by vintage physical-analog media, cassette tape decks, and vinyl turntables combined with modern social mechanics (YouTube + Discord + Twitter/X hybrid).

The project is structured as a modular monorepo containing a hardened **Express 5 / MongoDB** REST backend and a zero-framework, lightning-fast **Vanilla JavaScript & Vite** single-page application.

---

## ✨ Key Features

### 🎥 Analog Video Engine & Streaming
- **Cloud-Powered Video Ingestion**: Handles direct uploads with automated thumbnail extraction and asset management via Cloudinary.
- **Dynamic Watch Pipeline**: Real-time view incrementation (`$inc: { views: 1 }`), automatic watch-history synchronization, and video resolution adjustments.
- **Rich Video Search & Catalog**: Case-insensitive regex title/description search, query filters, sort options (`views`, `createdAt`, `duration`, `title`), and pagination.
- **Cascading Asset Cleanup**: Deleting a video automatically removes associated comments, polymorphic likes, playlist inclusions, watch history references, and cloud assets on Cloudinary.

### 🏛️ Sovereign Community Archives & Hubs
- **Discord-Style Community Rail**: Quick-switch between public vaults and private sovereign communities.
- **Access Control & Roles**: Community ownership, admin privileges, member rosters, and join request approval/rejection workflows.
- **Granular Privacy**: Toggle between open discovery and private, invite-only communities with unique auto-generated invite codes.
- **Scoped Content**: Filter videos, playlists, and community posts specifically within community boundaries.

### 💬 Micro-Posts & Community Feeds (Tweets)
- **Twitter/X-Style Posts**: Create, edit, and delete micro-posts with formatted author attributions.
- **Feed Filtering**: Global explore feed or community-scoped social streams.
- **Social Engagement**: Like tweets with the polymorphic like engine.

### 🎛️ Interactive Retro Turntable & Analog Decks
- **Custom Vinyl Turntable**: Interactive virtual record player with authentic vinyl tonearm mechanics, RPM pitch control, track scrubbing, and visual analog feedback.
- **Cassette & CRT Aesthetic**: Custom CSS design system inspired by tactile physical audio hardware, tape counters, and warm analog colorways.

### 💖 Polymorphic Like Engine
- **Unified Interactions**: Single atomic toggle endpoint supporting **videos**, **comments**, and **tweets**.
- **Data Integrity**: Database-level compound indexes (`[video, likedBy]`, `[comment, likedBy]`, `[tweet, likedBy]`) preventing duplicate likes and race conditions.

### 📂 Playlists, Library & Watch History
- **Custom Playlists**: Create, update, reorder, and remove videos with deduplication checks.
- **User Library**: Instant access to chronological watch history, liked videos archive, and user-curated playlists.
- **Channel Subscriptions**: Toggle channel subscriptions with mutual subscriber and subscribed-to counts.

### 📊 Creator Studio Dashboard
- **Channel Analytics**: High-level telemetry displaying aggregate view counts, total channel subscribers, video uploads count, and cumulative likes.
- **Video Management**: Creator catalog with toggleable public/private publishing controls, metadata editing, and video deletion.

### 🔒 Enterprise-Grade Security & Authentication
- **Dual-Token System**: Short-lived JWT Access Tokens combined with persistent Refresh Tokens stored in secure `HttpOnly` cookies.
- **Token Rotation**: Automated `/api/v1/users/refresh-token` endpoint for seamless session renewal.
- **Orphan Asset Prevention**: Updating avatars, cover banners, or thumbnails automatically purges obsolete cloud files on Cloudinary.
- **Multi-Layer Sanitization**: Passwords, refresh tokens, and Cloudinary public keys are strictly excluded from API outputs.

---

## 🏗️ Architecture & Monorepo Structure

```
project --01/
├── backend/                  # Node.js + Express 5 REST API
│   ├── public/temp/          # Temporary Multer disk cache (auto-cleaned)
│   ├── src/
│   │   ├── controllers/      # Route controllers (user, video, community, etc.)
│   │   ├── db/               # MongoDB Mongoose connection handler
│   │   ├── middlewares/      # JWT auth, Multer upload & error middleware
│   │   ├── models/           # Mongoose schemas (User, Video, Community, etc.)
│   │   ├── routes/           # Express router endpoints
│   │   ├── utils/            # ApiError, ApiResponse, asyncHandler, Cloudinary
│   │   ├── app.js            # Express app configuration & CORS setup
│   │   ├── constants.js      # Global database constants
│   │   └── index.js          # Entry point & HTTP server bootstrapper
│   ├── .env.example          # Sample environment configuration
│   └── package.json          # Backend dependencies and scripts
│
├── frontend/                 # Vite 8 + Vanilla JS Single Page Application
│   ├── public/               # Public assets and favicon
│   ├── src/
│   │   ├── api/              # Fetch API client with interceptors & token refresh
│   │   ├── assets/           # Application images and media
│   │   ├── components/       # Reusable UI views, modals, and player components
│   │   │   ├── AuthModal.js
│   │   │   ├── ChannelView.js
│   │   │   ├── CommunityAdminView.js
│   │   │   ├── CommunityRail.js
│   │   │   ├── DashboardView.js
│   │   │   ├── Navbar.js
│   │   │   ├── RetroTurntable.js
│   │   │   ├── UploadModal.js
│   │   │   ├── VideoGrid.js
│   │   │   └── WatchView.js
│   │   ├── router/           # HTML5 History API client-side router
│   │   ├── state/            # Reactive global state store (store.js)
│   │   ├── utils/            # Date formatters, helpers, and DOM builders
│   │   ├── main.js           # Frontend bootstrap and view mount coordinator
│   │   └── style.css         # Custom analog/retro design system
│   ├── index.html            # Main HTML document
│   ├── package.json          # Frontend dependencies and scripts
│   └── vite.config.js        # Vite config with API proxy to port 8000
│
└── README.md                 # Project documentation
```

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend Runtime** | Node.js (ES Modules, `type: module`) |
| **Framework** | Express 5 (`^5.2.1`) |
| **Database** | MongoDB with Mongoose (`^9.9.4`) & `mongoose-aggregate-paginate-v2` |
| **Cloud Storage** | Cloudinary SDK v2 (Videos, Thumbnails, Avatars, Banners) |
| **File Handling** | Multer (`^2.3.0`) with disk caching and MIME type validation |
| **Authentication** | JWT (`jsonwebtoken ^9.0.3`) & `bcrypt ^6.0.0` |
| **Frontend Runtime** | Vite 8 (`^8.3.4`) |
| **Frontend Framework**| Vanilla JavaScript (Zero framework overhead, native DOM manipulation) |
| **UI & Styling** | Pure CSS (Custom Retro-Analog design system, Space Grotesk & Space Mono) |
| **Icons** | Lucide Icons (`lucide ^1.61.0`) |

---

## 🚀 Getting Started

### Prerequisites
Make sure you have installed:
- [Node.js](https://nodejs.org/) (version `v18.0.0` or higher)
- [npm](https://www.npmjs.com/) (version `9.0.0` or higher)
- A running [MongoDB](https://www.mongodb.com/) instance (local or MongoDB Atlas connection URI)
- A free [Cloudinary](https://cloudinary.com/) account for media hosting

---

### 1. Backend Setup

1. Open your terminal and navigate to the `backend` directory:
   ```bash
   cd backend
   ```

2. Install backend dependencies:
   ```bash
   npm install
   ```

3. Create your environment configuration file from the template:
   ```bash
   cp .env.example .env
   ```

4. Open `.env` and fill in your credentials:
   ```env
   PORT=8000
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net
   CORS_ORIGIN=http://localhost:5173
   ACCESS_TOKEN_SECRET=your_jwt_access_token_secret_key_here
   ACCESS_TOKEN_EXPIRY=1d
   REFRESH_TOKEN_SECRET=your_jwt_refresh_token_secret_key_here
   REFRESH_TOKEN_EXPIRY=10d

   CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
   CLOUDINARY_API_KEY=your_cloudinary_api_key
   CLOUDINARY_API_SECRET=your_cloudinary_api_secret
   ```

5. Launch the backend development server:
   ```bash
   npm run dev
   ```
   The API will boot on `http://localhost:8000` (verifiable via `http://localhost:8000/api/v1/healthcheck`).

---

### 2. Frontend Setup

1. Open a new terminal tab and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```

2. Install frontend dependencies:
   ```bash
   npm install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```
   > **Note:** The Vite dev server is preconfigured with a reverse proxy forwarding `/api` requests directly to `http://localhost:8000`.

---

## 📡 REST API Reference

All routes are prefixed with `/api/v1`.

### 1. Healthcheck
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/healthcheck` | No | Server heartbeat and liveness probe |

### 2. Authentication & Users (`/users`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/users/register` | No | Register new user (requires avatar, optional cover) |
| `POST` | `/users/login` | No | Login with username/email and password |
| `POST` | `/users/logout` | **Yes** | Invalidate refresh token & clear auth cookies |
| `POST` | `/users/refresh-token` | No | Rotate JWT access and refresh tokens |
| `POST` | `/users/change-current-password` | **Yes** | Change current password |
| `GET` | `/users/get-current-user` | **Yes** | Retrieve currently authenticated user |
| `PATCH`| `/users/update-account` | **Yes** | Update full name and email address |
| `PATCH`| `/users/update-user-avatar` | **Yes** | Replace avatar image (purges old asset from Cloudinary) |
| `PATCH`| `/users/update-user-cover-image` | **Yes** | Replace cover image (purges old asset from Cloudinary) |
| `GET` | `/users/c/:username` | **Yes** | Fetch channel profile with subscriber statistics |
| `GET` | `/users/history` | **Yes** | Retrieve user's watch history |

### 3. Videos (`/videos`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/videos` | **Yes** | Query & paginate videos (with search, tags, and filters) |
| `POST` | `/videos` | **Yes** | Upload video & thumbnail to Cloudinary |
| `GET` | `/videos/:videoId` | **Yes** | Stream video, increment view counter, update history |
| `PATCH`| `/videos/:videoId` | **Yes** | Update video metadata or thumbnail |
| `DELETE`| `/videos/:videoId` | **Yes** | Delete video (triggers cascading cleanup) |
| `PATCH`| `/videos/toggle/publish/:videoId` | **Yes** | Toggle video public/draft status |

### 4. Sovereign Communities (`/communities`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/communities` | Optional | List public or discoverable communities |
| `POST` | `/communities` | **Yes** | Create a community (with avatar, privacy settings) |
| `GET` | `/communities/user` | **Yes** | List communities joined by current user |
| `POST` | `/communities/invite/:inviteCode` | **Yes** | Join a community via invite link/code |
| `GET` | `/communities/:communityId` | Optional | Retrieve community details and metadata |
| `PATCH`| `/communities/:communityId` | **Yes** | Update community details (admin/owner only) |
| `DELETE`| `/communities/:communityId` | **Yes** | Delete community (owner only) |
| `POST` | `/communities/:communityId/join` | **Yes** | Request to join / join open community |
| `GET` | `/communities/:communityId/requests` | **Yes** | View pending join requests (admin only) |
| `POST` | `/communities/:communityId/requests` | **Yes** | Approve or reject join request |
| `GET` | `/communities/:communityId/members` | Optional | List community members |
| `DELETE`| `/communities/:communityId/members/:userId` | **Yes** | Remove member from community |

### 5. Comments (`/comments`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/comments/:videoId` | **Yes** | Get paginated comments for a video |
| `POST` | `/comments/:videoId` | **Yes** | Post a new comment |
| `PATCH`| `/comments/c/:commentId` | **Yes** | Edit an existing comment |
| `DELETE`| `/comments/c/:commentId` | **Yes** | Delete comment |

### 6. Polymorphic Likes (`/likes`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/likes/toggle/v/:videoId` | **Yes** | Toggle like on a video |
| `POST` | `/likes/toggle/c/:commentId` | **Yes** | Toggle like on a comment |
| `POST` | `/likes/toggle/t/:tweetId` | **Yes** | Toggle like on a tweet |
| `GET` | `/likes/videos` | **Yes** | Retrieve all videos liked by authenticated user |

### 7. Playlists (`/playlists`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/playlists` | **Yes** | Create a new playlist |
| `GET` | `/playlists/:playlistId` | **Yes** | Get playlist details and populated video items |
| `PATCH`| `/playlists/:playlistId` | **Yes** | Update playlist title and description |
| `DELETE`| `/playlists/:playlistId` | **Yes** | Delete playlist |
| `PATCH`| `/playlists/add/:videoId/:playlistId` | **Yes** | Add video to playlist |
| `PATCH`| `/playlists/remove/:videoId/:playlistId`| **Yes** | Remove video from playlist |
| `GET` | `/playlists/user/:userId` | **Yes** | Get all playlists created by a specific user |

### 8. Subscriptions (`/subscriptions`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/subscriptions/c/:channelId` | **Yes** | Subscribe/unsubscribe to a channel |
| `GET` | `/subscriptions/c/:channelId` | **Yes** | Get subscriber list of a channel |
| `GET` | `/subscriptions/u/:subscriberId`| **Yes** | Get channels subscribed to by a user |

### 9. Tweets / Social Posts (`/tweets`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/tweets` | **Yes** | Post a micro-blogging update |
| `GET` | `/tweets/user/:userId` | **Yes** | Retrieve tweets posted by a user |
| `PATCH`| `/tweets/:tweetId` | **Yes** | Update an existing tweet |
| `DELETE`| `/tweets/:tweetId` | **Yes** | Delete a tweet |

### 10. Creator Studio Dashboard (`/dashboard`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/dashboard/stats` | **Yes** | Aggregate stats (total views, subscribers, likes, videos) |
| `GET` | `/dashboard/videos` | **Yes** | Paginated list of videos published by creator |

---

## 🧭 Frontend Routing (SPA)

The frontend features an HTML5 History API client-side router with automatic state synchronization:

| Path | View | Description |
| :--- | :--- | :--- |
| `/` or `/home` | `home` | Video feed with category chips, featured reels, and community rail |
| `/explore` | `explore` | Search and discovery view with tag filtering |
| `/watch/:videoId` | `watch` | Analog tape cinema view, player controls, comments, and recommendations |
| `/community` or `/tweets` | `community` | Micro-posting feed and community discussions |
| `/library` or `/history` | `library` | User watch history, subscriptions, and quick playlists |
| `/playlists?id=:id` | `playlists` | Playlist manager, video sequencing, and playback |
| `/dashboard` or `/studio` | `dashboard` | Creator studio with channel telemetry and video manager |
| `/c/:username` or `/@:username` | `channel` | Creator channel profile, stats, subscriber button, and uploads |
| `/community-admin` | `community-admin` | Manage community settings, roster, and pending membership requests |
| `/join/:inviteCode` | `community` | Accept an invite to a sovereign community vault |

---

## 💾 Database Schema Overview

```mermaid
erDiagram
    USER ||--o{ VIDEO : "publishes"
    USER ||--o{ COMMENT : "authors"
    USER ||--o{ LIKE : "creates"
    USER ||--o{ PLAYLIST : "creates"
    USER ||--o{ TWEET : "posts"
    USER ||--o{ SUBSCRIPTION : "subscribes/channel"
    USER ||--o{ COMMUNITY : "owns/members"
    
    VIDEO ||--o{ COMMENT : "contains"
    VIDEO ||--o{ LIKE : "receives"
    VIDEO }o--o{ PLAYLIST : "belongs to"
    
    TWEET ||--o{ LIKE : "receives"
    COMMENT ||--o{ LIKE : "receives"
```

### Models & Key Fields
- **User**: `username`, `email`, `fullName`, `avatar`, `coverImage`, `watchHistory[]`, `password` (hashed), `refreshToken`.
- **Video**: `videoFile` (Cloudinary URL), `thumbnail` (Cloudinary URL), `title`, `description`, `duration`, `views`, `isPublished`, `owner`, `community`.
- **Community**: `name`, `description`, `avatar`, `isPrivate`, `owner`, `admins[]`, `members[]`, `joinRequests[]`, `inviteCode`.
- **Comment**: `content`, `video`, `owner`.
- **Like**: `video`, `comment`, `tweet`, `likedBy`.
- **Playlist**: `name`, `description`, `videos[]`, `owner`.
- **Subscription**: `subscriber`, `channel`.
- **Tweet**: `content`, `owner`, `community`.

---

## 🛡️ Best Practices & Quality Standards

- **Zero Orphaned Media**: Cloud assets on Cloudinary are destroyed via API when an entity is removed or updated.
- **Fail-Safe Multer Storage**: Any file upload failure automatically cleans up temporary files saved to `public/temp`.
- **Centralized Error Handling**: Standardized responses using custom `ApiError` and `ApiResponse` wrappers.
- **Defensive Indexing**: MongoDB compound unique indexes prevent duplicate likes, duplicate subscriptions, and race conditions.

---

## 📜 Available Scripts

### Backend (`/backend`)
```bash
npm run dev        # Run backend server with nodemon and live reload
```

### Frontend (`/frontend`)
```bash
npm run dev        # Launch Vite development server on port 5173
npm run build      # Build production bundle to /dist
npm run preview    # Preview production bundle locally
```

---

## 📄 License

This project is licensed under the [ISC License](file:///Users/udit/vs%20code%20/big%20projects%20/project%20--01/backend/package.json#L16).
