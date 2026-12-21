import { apiGet, apiPost, closeModal, initForestParticles, openModal, showToast } from "./api.js";
import {
  renderAchievementsView,
  renderInsightView,
  renderOnboarding,
  renderRatingView,
  renderTodayView,
} from "./views_core.js";
import { renderProfileView, renderSeasonView, renderToolsView, setActiveToolTab } from "./views_extra.js";
import { renderWorkoutsView } from "./views_workouts.js";

let appState = null;
let currentTab = "today";

function updateHud(state) {
  const hud = document.getElementById("hud-header");
  const nav = document.getElementById("bottom-nav");
  if (!state.onboarded) {
    hud.classList.add("hidden");
    nav.classList.add("hidden");
    return;
  }
  hud.classList.remove("hidden");
  nav.classList.remove("hidden");

  document.getElementById("pill-streak").textContent = `🔥 ${state.progress.streak}`;
  document.getElementById("pill-ach").textContent = `🏆 ${(state.unlocked_achievements || []).length}`;
  document.getElementById("pill-xp").textContent = `✦ ${state.progress.total_xp.toLocaleString()}`;
}

function navigateTab(tab, subTab = null) {
  currentTab = tab;
  if (tab === "tools" && subTab) setActiveToolTab(subTab);
  renderActiveView();
}

function renderActiveView() {
  if (!appState) return;
  updateHud(appState);

  const views = {
    onboarding: document.getElementById("view-onboarding"),
    today: document.getElementById("view-today"),
    workouts: document.getElementById("view-workouts"),
    insight: document.getElementById("view-insight"),
    season: document.getElementById("view-season"),
    profile: document.getElementById("view-profile"),
    rating: document.getElementById("view-rating"),
    achievements: document.getElementById("view-achievements"),
    tools: document.getElementById("view-tools"),
  };

  Object.values(views).forEach((el) => el.classList.add("hidden"));

  if (!appState.onboarded) {
    views.onboarding.classList.remove("hidden");
    renderOnboarding(views.onboarding, (nextState) => {
      appState = nextState;
      currentTab = "today";
      renderActiveView();
    });
    return;
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === currentTab);
  });

  const target = views[currentTab] || views.today;
  target.classList.remove("hidden");

  const onUpdate = (nextState) => {
    appState = nextState;
    renderActiveView();
  };

  if (currentTab === "today") renderTodayView(target, appState, onUpdate);
  else if (currentTab === "workouts") renderWorkoutsView(target, appState, onUpdate);
  else if (currentTab === "insight") renderInsightView(target, appState, navigateTab);
  else if (currentTab === "season") renderSeasonView(target, appState);
  else if (currentTab === "profile") renderProfileView(target, appState, onUpdate, navigateTab);
  else if (currentTab === "rating") renderRatingView(target, appState, () => navigateTab("today"));
  else if (currentTab === "achievements") renderAchievementsView(target, appState, () => navigateTab("today"));
  else if (currentTab === "tools") renderToolsView(target, appState, onUpdate, () => navigateTab("today"));
}

function openSettingsModal() {
  if (!appState) return;
  openModal(`
    <div class="section-header" style="margin-bottom:12px;">
      <span class="display-font" style="font-size:18px;">System Settings</span>
      <button id="set-close" class="sq-icon-btn">✕</button>
    </div>
    <div class="card" style="margin-bottom:10px;">
      <div class="section-header">
        <div>
          <div style="font-weight:800;font-size:13px;">Hard Mode</div>
          <div class="muted" style="font-size:11px;">100% quests required or -60 XP</div>
        </div>
        <button id="set-hard" class="btn btn-sm ${appState.profile.hard_mode ? "btn-danger" : "btn-ghost"}">
          ${appState.profile.hard_mode ? "ON 🔥" : "OFF"}
        </button>
      </div>
    </div>
    <button id="set-rating" class="btn btn-ghost btn-full" style="margin-bottom:8px;">✦ Open Your Rating & Level</button>
    <button id="set-health" class="btn btn-ghost btn-full" style="margin-bottom:8px;">⌚ Google Health / Fitbit Sync</button>
    <button id="set-reset" class="btn btn-danger btn-full">Reset 66-Day Program</button>
  `);
  document.getElementById("set-close").onclick = closeModal;
  document.getElementById("set-hard").onclick = async () => {
    const res = await apiPost("/api/settings", { hard_mode: !appState.profile.hard_mode });
    appState = res.state;
    closeModal();
    showToast(appState.profile.hard_mode ? "Hard Mode ON 🔥" : "Standard Mode ON");
    renderActiveView();
  };
  document.getElementById("set-rating").onclick = () => {
    closeModal();
    navigateTab("rating");
  };
  document.getElementById("set-health").onclick = () => {
    closeModal();
    navigateTab("tools", "wellness");
  };
  document.getElementById("set-reset").onclick = async () => {
    const res = await apiPost("/api/reset", {});
    appState = res.state;
    closeModal();
    showToast("Program reset to Day 1.");
    renderActiveView();
  };
}

async function init() {
  initForestParticles();
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.onclick = () => navigateTab(btn.dataset.tab);
  });

  document.getElementById("pill-streak").onclick = () => navigateTab("today");
  document.getElementById("pill-ach").onclick = () => navigateTab("achievements");
  document.getElementById("pill-xp").onclick = () => navigateTab("rating");
  document.getElementById("btn-health-sync").onclick = () => navigateTab("tools", "wellness");
  document.getElementById("btn-settings").onclick = openSettingsModal;

  document.getElementById("modal-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "modal-backdrop") closeModal();
  });

  const res = await apiGet("/api/state");
  appState = res.state;
  if (!appState?.computed?.api_version || appState.computed.api_version < 2) {
    showToast("Server update pending: stop & restart python3 server.py, then refresh.", "penalty");
  }
  renderActiveView();

  // Background auto-sync poller for Google Health / Fitbit inbox drops
  setInterval(async () => {
    if (!appState?.onboarded || !appState?.wellness?.health_sync?.auto_sync_enabled) return;
    try {
      const syncRes = await apiPost("/api/health/autosync", {});
      if ((syncRes.meta?.files_processed || 0) > 0) {
        appState = syncRes.state;
        const rw = syncRes.meta?.rewards_unlocked?.length || 0;
        showToast(`Google Health Auto-Synced!${rw ? ` ${rw} reward(s) unlocked!` : ""}`);
        renderActiveView();
      }
    } catch (_) {}
  }, 30000);
}

init();
