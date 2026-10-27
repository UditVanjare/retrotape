// RetroTape Main Entry Point

import "./style.css";
import { store } from "./state/store.js";
import { renderNavbar } from "./components/Navbar.js";
import { renderVideoGrid } from "./components/VideoGrid.js";
import { renderWatchView } from "./components/WatchView.js";
import { renderTweetsFeed } from "./components/TweetsFeed.js";
import { renderPlaylistsView } from "./components/PlaylistsView.js";
import { renderDashboardView } from "./components/DashboardView.js";
import { renderChannelView } from "./components/ChannelView.js";
import { renderLibraryView } from "./components/LibraryView.js";
import { renderSubscriptionsView } from "./components/SubscriptionsView.js";
import { renderCommunityRail } from "./components/CommunityRail.js";
import { renderCommunityAdminView } from "./components/CommunityAdminView.js";
import { renderWelcomeCommunityHub } from "./components/WelcomeCommunityHub.js";
import { renderFooter } from "./components/Footer.js";
import { initUploadModal } from "./components/UploadModal.js";
import { initAuthModal } from "./components/AuthModal.js";
import { initSettingsModal } from "./components/SettingsModal.js";
import { initCreateCommunityModal } from "./components/CreateCommunityModal.js";
import { initDiscoverCommunitiesModal } from "./components/DiscoverCommunitiesModal.js";
import { initLegalSlideModal } from "./components/LegalSlideModal.js";
import { initRouter } from "./router/router.js";

// Initialize Modals (Single instance in DOM)
initUploadModal();
initAuthModal();
initSettingsModal();
initCreateCommunityModal();
initDiscoverCommunitiesModal();
initLegalSlideModal();

const appRoot = document.getElementById("app");
appRoot.innerHTML = `
  <div class="app-layout">
    <div id="community-rail-slot" class="site-community-rail"></div>
    <aside id="sidebar-slot" class="site-sidebar"></aside>
    <div class="main-column">
      <header id="topbar-slot" class="site-topbar"></header>
      <main id="app-main-content" class="main-content-slot"></main>
    </div>
  </div>
  <div id="footer-slot"></div>
`;

const communityRailSlot = document.getElementById("community-rail-slot");
const sidebarSlot = document.getElementById("sidebar-slot");
const topbarSlot = document.getElementById("topbar-slot");
const mainContent = document.getElementById("app-main-content");
const footerSlot = document.getElementById("footer-slot");

// Render persistent footer
renderFooter(footerSlot);

// View Router
function renderCurrentView(state) {
  // Always update Community Rail, Sidebar & Topbar with current state
  renderCommunityRail(communityRailSlot);
  renderNavbar({ sidebarSlot, topbarSlot });

  const userComms = state.userCommunities || [];
  const hasJoinedCommunity = userComms.length > 0;
  const view = state.activeView;

  // If user is not joined at any community, show the Welcome / Community Hub page
  // (Exception: permit direct video watch links if videoId exists)
  if (!hasJoinedCommunity && view !== "watch" && view !== "channel") {
    renderWelcomeCommunityHub(mainContent);
    return;
  }

  // When user is joined at a community, the welcome hub is completely hidden:
  if (view === "home") {
    mainContent.innerHTML = `<div id="grid-slot"></div>`;
    const commName = state.activeCommunity?.name ? state.activeCommunity.name.toUpperCase() : "COMMUNITY";
    renderVideoGrid(mainContent.querySelector("#grid-slot"), {
      title: `${commName} TAPE VAULT`,
      showFilters: true,
      initialTag: state.activeTag || "all",
    });
  } else if (view === "explore") {
    mainContent.innerHTML = `<div id="grid-slot"></div>`;
    const commName = state.activeCommunity?.name ? state.activeCommunity.name.toUpperCase() : "COMMUNITY";
    renderVideoGrid(mainContent.querySelector("#grid-slot"), {
      title: `EXPLORE ${commName} TAPES`,
      showFilters: true,
      initialQuery: state.searchQuery,
      initialTag: state.activeTag || "all",
    });
  } else if (view === "watch") {
    renderWatchView(mainContent, state.activeVideoId);
  } else if (view === "community") {
    renderTweetsFeed(mainContent);
  } else if (view === "community-admin") {
    renderCommunityAdminView(mainContent);
  } else if (view === "subscriptions") {
    store.setView("library");
  } else if (view === "playlists") {
    renderPlaylistsView(mainContent);
  } else if (view === "dashboard") {
    renderDashboardView(mainContent);
  } else if (view === "channel") {
    renderChannelView(mainContent, state.activeChannelUsername);
  } else if (view === "library") {
    renderLibraryView(mainContent);
  } else {
    store.setView("home");
  }
}

// Initialize Router with Store (parses initial URL & sets activeView/params)
initRouter(store);

// Subscribe to store updates
store.subscribe((state) => {
  renderCurrentView(state);
});

// Initial paint
renderCurrentView(store.getState());

// Session validation and health check
store.initSession().then(() => {
  renderCurrentView(store.getState());
});
