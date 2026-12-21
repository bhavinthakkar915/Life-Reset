import { BOOK_SUMMARIES, DISTRACTING_APPS, MEAL_PRESETS } from "./data.js";
import { apiPost, closeModal, escapeHtml, openModal, showToast } from "./api.js";

let activeToolTab = "wellness";
let previewAuraTier = null;
let selectedHealthProvider = "Fitbit Air Fitness Tracker";

const AURA_TIER_LABELS = {
  1: "Dormant Spark",
  2: "Awakened Flame",
  3: "Surge Aura",
  4: "Sovereign Power",
  5: "Monarch Transcendent",
};

function parseHealthCsv(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) throw new Error("CSV needs a header row and at least one data row");
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/["']/g, ""));
  const cols = lines[lines.length - 1].split(",").map((c) => c.trim().replace(/["']/g, ""));
  const row = {};
  headers.forEach((h, i) => {
    row[h] = cols[i];
  });
  const pickNum = (...keys) => {
    for (const k of keys) {
      if (row[k] !== undefined && row[k] !== "" && !Number.isNaN(Number(row[k]))) {
        return Number(row[k]);
      }
    }
    return undefined;
  };
  const payload = {};
  const steps = pickNum("steps", "step_count", "total_steps");
  const activeKcal = pickNum("active_kcal", "active_calories", "activity_calories");
  const caloriesBurned = pickNum("calories_burned", "calories", "total_calories");
  const sleepHours = pickNum("sleep_hours", "sleep", "hours_asleep");
  const sleepMinutes = pickNum("minutes_asleep", "sleep_minutes");
  const restingHr = pickNum("resting_hr_bpm", "resting_hr", "resting_heart_rate", "rhr");
  const heartRate = pickNum("heart_rate_bpm", "heart_rate", "avg_hr", "bpm");
  const waterMl = pickNum("water_ml", "water", "hydration_ml");
  if (steps !== undefined) payload.steps = Math.round(steps);
  if (activeKcal !== undefined) payload.active_kcal = Math.round(activeKcal);
  if (caloriesBurned !== undefined) payload.calories_burned = Math.round(caloriesBurned);
  if (sleepHours !== undefined) payload.sleep_hours = Number(sleepHours.toFixed(1));
  else if (sleepMinutes !== undefined) payload.sleep_hours = Number((sleepMinutes / 60).toFixed(1));
  if (restingHr !== undefined) payload.resting_hr_bpm = Math.round(restingHr);
  if (heartRate !== undefined) payload.heart_rate_bpm = Math.round(heartRate);
  if (waterMl !== undefined) payload.water_ml = Math.round(waterMl);
  if (Object.keys(payload).length === 0) {
    throw new Error("No recognized health columns found in CSV");
  }
  return payload;
}

export function setActiveToolTab(tab) {
  activeToolTab = tab;
}

const focusTimer = {
  presetMinutes: 25,
  remainingSec: 25 * 60,
  running: false,
  intervalId: null,
};

const breathState = {
  running: false,
  phaseText: "Tap Start to Begin",
  phaseClass: "",
  timerId: null,
};

/* SCREEN 4: SEASON (matches Screenshot 4) */
export function renderSeasonView(container, state) {
  const board = state.computed.leaderboard || [];
  const tier = state.computed.season_tier;
  const totalXp = state.progress.total_xp;
  const nextXp = tier.next_xp || totalXp + 500;
  const xpLeft = Math.max(0, nextXp - totalXp);
  const pctToNext = tier.next_xp ? Math.min(100, Math.round((totalXp / tier.next_xp) * 100)) : 100;
  const filledSegs = Math.max(1, Math.min(5, Math.ceil((pctToNext / 100) * 5)));
  const dailyBars = state.computed.daily_xp_bars || [{ day: 1, xp: 40 }];
  const maxBar = Math.max(100, ...dailyBars.map((b) => b.xp));
  const playerRow = board.find((r) => r.is_player);

  container.innerHTML = `
    <div class="section-header">
      <h1 class="display-font" style="font-size:28px;">Season</h1>
      <div style="display:flex;align-items:center;gap:8px;">
        <div style="text-align:right;">
          <div style="font-weight:800;font-size:13px;">14d 6h</div>
          <div class="micro-label" style="font-size:8px;">CLOSES</div>
        </div>
        <span class="sq-icon-btn">ⓘ</span>
      </div>
    </div>

    <!-- Gold Season Tier Card (Screenshot 4) -->
    <div class="card card-gold">
      <div class="section-header" style="margin-bottom:10px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:42px;height:42px;border-radius:8px;background:rgba(76,168,117,0.2);border:1px solid var(--gold);display:flex;align-items:center;justify-content:center;font-size:20px;">🏆</div>
          <div>
            <div class="micro-label" style="color:var(--gold);">SEASON 1 · 66-DAY LEAGUE</div>
            <div class="display-font" style="font-size:20px;color:#fff;">${escapeHtml(tier.name)} Tier</div>
            <div class="muted" style="font-size:11px;">${totalXp.toLocaleString()} XP this season</div>
          </div>
        </div>
        <svg viewBox="0 0 70 28" width="70" height="28">
          <polyline points="2,24 18,19 34,15 50,10 66,4" fill="none" stroke="#4ca875" stroke-width="2"/>
          <circle cx="50" cy="10" r="3" fill="#4ca875"/>
        </svg>
      </div>

      <div class="section-header" style="font-size:11px;">
        <span><strong style="color:var(--gold);">${xpLeft.toLocaleString()} XP</strong> left to next tier</span>
        <span class="muted">${pctToNext}%</span>
      </div>
      <div class="season-blocks">
        ${Array.from({ length: 5 }, (_, i) => `<div class="season-block ${i < filledSegs ? "filled" : ""}"></div>`).join("")}
      </div>

      <div class="two-col-grid">
        <div class="card" style="padding:10px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:20px;">💠</span>
            <div>
              <div style="font-weight:800;font-size:12px;">S3 Frame</div>
              <div class="muted" style="font-size:10px;">${totalXp >= 300 ? "UNLOCKED" : "300 XP"}</div>
            </div>
          </div>
        </div>
        <div class="card" style="padding:10px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:20px;">🔒</span>
            <div>
              <div style="font-weight:800;font-size:12px;">Wallpaper</div>
              <div class="muted" style="font-size:10px;">5,000 XP</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Daily XP Bar Chart -->
    <div class="card">
      <div class="section-header">
        <span class="micro-label">DAILY XP · THIS SEASON</span>
        <span class="muted" style="font-size:10px;">■ You ${dailyBars[dailyBars.length - 1]?.xp || 0} · <span style="color:var(--crimson);">Avg 63</span></span>
      </div>
      <div class="daily-xp-chart">
        ${dailyBars
          .map(
            (b) => `<div class="xp-bar-col" style="height:${Math.max(8, Math.round((b.xp / maxBar) * 64))}px;" title="Day ${b.day}: ${b.xp} XP"></div>`
          )
          .join("")}
        ${Array.from({ length: Math.max(0, 18 - dailyBars.length) }, () => `<div class="xp-bar-col" style="height:4px;opacity:0.2;"></div>`).join("")}
      </div>
    </div>

    <!-- Leaderboard (Screenshot 4) -->
    <div class="card">
      <div class="section-header" style="margin-bottom:8px;">
        <span class="micro-label">LEADERBOARD · ${board.length}</span>
        <span class="micro-label">XP · TODAY</span>
      </div>
      ${board
        .filter((r) => !r.is_player)
        .map(
          (row) => `
        <div class="leader-row">
          <div style="width:20px;font-weight:800;font-size:12px;color:${row.rank <= 3 ? "var(--emerald)" : "var(--text-muted)"};">${row.rank}</div>
          <img class="avatar-circle" src="${escapeHtml(row.avatar_image)}" alt="${escapeHtml(row.name)}" style="border-color:${row.tier.color};" />
          <div style="flex:1;min-width:0;">
            <div style="font-size:13px;font-weight:800;">${escapeHtml(row.name)} ${row.flag || ""} <span style="color:var(--orange-bright);font-size:11px;">🔥${row.streak}</span></div>
            <div class="muted" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(row.goal || "66-Day Reset")}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:13px;font-weight:900;">${row.xp.toLocaleString()}</div>
            <div style="font-size:10px;color:var(--emerald);font-weight:700;">(+${row.delta_xp || 40})</div>
          </div>
        </div>`
        )
        .join("")}

      ${
        playerRow
          ? `<div class="leader-row is-player-pinned">
              <div style="font-weight:900;font-size:13px;">#${playerRow.rank}</div>
              <img class="avatar-circle" src="${escapeHtml(playerRow.avatar_image)}" alt="You" style="border-color:#050806;" />
              <div style="flex:1;">
                <div style="font-size:13px;font-weight:900;">You</div>
                <div style="font-size:11px;opacity:0.8;">${escapeHtml(playerRow.goal || "66-Day Reset")}</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:14px;font-weight:900;">${playerRow.xp.toLocaleString()}</div>
                <div style="font-size:10px;font-weight:800;">(+${playerRow.delta_xp || 0} XP)</div>
              </div>
            </div>`
          : ""
      }
    </div>
  `;
}

/* SCREEN 7: PROFILE (matches Screenshot 7) */
export function renderProfileView(container, state, onStateUpdate, onNavigate) {
  const tier = state.computed.season_tier;
  const avatar = state.computed.avatar;
  const characters = state.computed.anime_characters || [];
  const friend = state.friends[0] || { id: "f_demo", name: "Alex Mercer", streak: 5, nudged: false };
  const questsDoneToday = (state.computed.today_quests || []).filter((q) => q.completed).length;
  const recentLogs = state.activity_log || [];
  const aura = state.computed.aura || {
    tier: 1,
    name: "Dormant Spark",
    color: "#2ea866",
    power_level: state.progress.total_xp || 0,
    next_xp: 250,
    progress_pct: 0,
  };
  const shownTier = previewAuraTier || aura.tier;
  const shownAuraName = previewAuraTier ? AURA_TIER_LABELS[previewAuraTier] : aura.name;

  container.innerHTML = `
    <div class="section-header">
      <h1 class="display-font" style="font-size:24px;">PROFILE</h1>
      <div style="display:flex;gap:6px;">
        <button id="prof-sync-btn" class="btn btn-ghost btn-sm">⌚ Bio-Sync</button>
        <button id="prof-rating-btn" class="btn btn-ghost btn-sm">✦ Rating</button>
      </div>
    </div>

    <!-- Friend Streak On Fire Banner (Screenshot 7) -->
    <div class="card card-amber">
      <div class="micro-label" style="color:#6ee7b7;margin-bottom:8px;">FRIEND STREAK · ON FIRE</div>
      <div class="section-header">
        <div style="display:flex;align-items:center;gap:10px;">
          <div class="dual-avatar-stack">
            <img src="${escapeHtml(avatar.image)}" alt="You" />
            <img src="/avatars/cyber_striker.jpg" alt="Friend" />
          </div>
          <div>
            <div class="display-font" style="font-size:20px;">🔥 ${Math.max(1, state.progress.streak || friend.streak)} DAYS</div>
            <div class="muted" style="font-size:11px;color:#c7dcd0;">Both opened Life Reset today.</div>
          </div>
        </div>
        <button id="prof-nudge-btn" class="btn btn-orange btn-sm" ${friend.nudged ? "disabled" : ""}>
          ${friend.nudged ? "NUDGED ✓" : "💪 NUDGE"}
        </button>
      </div>
    </div>

    <!-- Central Profile Card with Evolving Animated Aura (Screenshot 7) -->
    <div class="card" style="text-align:center;">
      <div class="aura-stage aura-tier-${shownTier}" aria-label="${escapeHtml(avatar.name)} aura tier ${shownTier}">
        <div class="aura-ring"></div>
        <div class="aura-ring-2"></div>
        <div class="aura-ring-3"></div>
        <span class="aura-spark s1"></span>
        <span class="aura-spark s2"></span>
        <span class="aura-spark s3"></span>
        <span class="aura-spark s4"></span>
        <img class="profile-center-avatar" src="${escapeHtml(avatar.image)}" alt="${escapeHtml(avatar.name)}" style="border-color:${avatar.aura};" />
      </div>
      <div class="display-font" style="font-size:22px;">${escapeHtml(state.profile.name)} ⚡</div>
      <div class="micro-label" style="color:${aura.color};margin-top:4px;letter-spacing:1.2px;">
        TIER ${shownTier} · ${escapeHtml(shownAuraName.toUpperCase())}${previewAuraTier ? " (PREVIEW)" : ""}
      </div>
      <div style="display:flex;justify-content:center;gap:8px;margin:8px 0 10px;flex-wrap:wrap;">
        <span class="status-pill" style="border-color:${tier.color};color:${tier.color};">🏆 ${escapeHtml(tier.name.toUpperCase())}</span>
        <span class="btn-orange" style="font-size:11px;font-weight:800;padding:4px 10px;border-radius:999px;">DAY ${state.progress.current_day}/66</span>
        <span class="status-pill" style="border-color:#34d399;color:#86efac;">PWR ${Number(aura.power_level || 0).toLocaleString()}</span>
      </div>
      <div style="max-width:260px;margin:0 auto 10px;text-align:left;">
        <div class="section-header" style="font-size:10px;margin-bottom:4px;">
          <span class="micro-label">AURA EVOLUTION</span>
          <span class="muted">${aura.next_xp ? `${state.progress.total_xp.toLocaleString()} / ${aura.next_xp.toLocaleString()} XP` : "MAX TIER"}</span>
        </div>
        <div class="xp-track"><div class="xp-fill" style="width:${aura.progress_pct}%;background:linear-gradient(90deg, var(--emerald), #86efac);"></div></div>
      </div>
      <div style="display:flex;justify-content:center;gap:5px;margin-bottom:12px;flex-wrap:wrap;">
        ${[1, 2, 3, 4, 5]
          .map(
            (t) => `<button class="btn btn-sm ${shownTier === t && previewAuraTier ? "btn-orange" : !previewAuraTier && aura.tier === t ? "btn-cream" : "btn-ghost"}" style="padding:4px 8px;font-size:10px;" data-aura-preview="${t}">T${t}</button>`
          )
          .join("")}
        ${
          previewAuraTier
            ? `<button id="aura-reset-preview" class="btn btn-ghost btn-sm" style="padding:4px 8px;font-size:10px;">Live</button>`
            : ""
        }
      </div>
      <div class="micro-label">GOAL OF THIS MONTH</div>
      <div style="font-weight:800;font-size:15px;margin-top:4px;">${escapeHtml(state.profile.goal)}</div>
    </div>

    <!-- 2x2 Stats Grid (Screenshot 7) -->
    <div class="two-col-grid">
      <div class="card">
        <div class="micro-label">CLASS ARCHETYPE</div>
        <div style="font-weight:900;font-size:16px;margin-top:4px;">${escapeHtml(avatar.title)}</div>
      </div>
      <div class="card">
        <div class="micro-label">CURRENT STREAK</div>
        <div class="display-font" style="font-size:20px;margin-top:4px;">${state.progress.streak} 🔥</div>
      </div>
      <div class="card">
        <div class="micro-label">TASKS TODAY</div>
        <div class="display-font" style="font-size:20px;margin-top:4px;">${questsDoneToday}</div>
      </div>
      <div class="card">
        <div class="micro-label">SEASON XP</div>
        <div class="display-font" style="font-size:20px;margin-top:4px;">${state.progress.total_xp.toLocaleString()}</div>
      </div>
    </div>

    <!-- Select Anime Character Avatar -->
    <div class="card">
      <div class="micro-label" style="margin-bottom:6px;">SWITCH ANIME CHARACTER AVATAR</div>
      <div class="avatar-grid">
        ${characters
          .map(
            (c) => `
          <button class="avatar-card ${c.id === avatar.id ? "selected" : ""}" data-pick-avatar="${c.id}">
            <img src="${escapeHtml(c.image)}" alt="${escapeHtml(c.name)}" />
            <div style="font-size:12px;font-weight:800;">${escapeHtml(c.name)}</div>
            <div class="muted" style="font-size:10px;">${escapeHtml(c.title)}</div>
          </button>`
          )
          .join("")}
      </div>
    </div>

    <!-- Recent Activity (Screenshot 7) -->
    <div class="card">
      <div class="section-header" style="margin-bottom:8px;">
        <span class="micro-label">RECENT ACTIVITY</span>
        <span class="muted" style="font-size:10px;">Last 5 events</span>
      </div>
      ${
        recentLogs.length
          ? recentLogs
              .slice(0, 5)
              .map(
                (l) => `
              <div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--border);">
                <div class="status-pill" style="flex-direction:column;padding:4px 8px;font-size:10px;">DAY ${l.day}</div>
                <div style="flex:1;font-size:12px;font-weight:700;">${escapeHtml(l.text)}</div>
              </div>`
              )
              .join("")
          : `<div class="muted" style="font-size:12px;">Complete quests or workouts to log activity.</div>`
      }
    </div>

    <!-- Accountability Friend Code -->
    <div class="card">
      <div class="section-header" style="margin-bottom:8px;">
        <span class="micro-label">ADD FRIEND BY CODE</span>
        <span class="status-pill status-pill-orange">${escapeHtml(state.profile.friend_code)}</span>
      </div>
      <div style="display:flex;gap:8px;">
        <input id="friend-code-input" class="input" placeholder="e.g. LR-7K2P" />
        <button id="add-friend-btn" class="btn btn-orange btn-sm">Add</button>
      </div>
    </div>

    <!-- Protocol Settings -->
    <div class="card">
      <div class="section-header" style="margin-bottom:12px;">
        <div>
          <div style="font-size:13px;font-weight:800;">Hard Mode Accountability</div>
          <div class="muted" style="font-size:11px;">100% quests required daily or -60 XP</div>
        </div>
        <button id="toggle-hard-mode" class="btn btn-sm ${state.profile.hard_mode ? "btn-danger" : "btn-ghost"}">
          ${state.profile.hard_mode ? "ON 🔥" : "OFF"}
        </button>
      </div>
      <button id="reset-app-btn" class="btn btn-danger btn-full">Reset 66-Day Program</button>
    </div>
  `;

  container.querySelector("#prof-sync-btn").onclick = () => onNavigate("tools", "wellness");
  container.querySelector("#prof-rating-btn").onclick = () => onNavigate("rating");

  container.querySelector("#prof-nudge-btn").onclick = async () => {
    const res = await apiPost("/api/friends/nudge", { friend_id: friend.id });
    showToast(`Nudge sent to ${friend.name}!`);
    onStateUpdate(res.state);
  };

  container.querySelectorAll("[data-aura-preview]").forEach((btn) => {
    btn.onclick = () => {
      previewAuraTier = Number(btn.dataset.auraPreview);
      renderProfileView(container, state, onStateUpdate, onNavigate);
    };
  });

  const resetAuraBtn = container.querySelector("#aura-reset-preview");
  if (resetAuraBtn) {
    resetAuraBtn.onclick = () => {
      previewAuraTier = null;
      renderProfileView(container, state, onStateUpdate, onNavigate);
    };
  }

  container.querySelectorAll("[data-pick-avatar]").forEach((btn) => {
    btn.onclick = async () => {
      const res = await apiPost("/api/avatar/select", { avatar_id: btn.dataset.pickAvatar });
      showToast(`Equipped ${res.state.computed.avatar.name}!`);
      onStateUpdate(res.state);
    };
  });

  container.querySelector("#add-friend-btn").onclick = async () => {
    const code = container.querySelector("#friend-code-input").value.trim();
    if (!code) return;
    const res = await apiPost("/api/friends/add", { code });
    showToast(`Added ally ${code.toUpperCase()}`);
    onStateUpdate(res.state);
  };

  container.querySelector("#toggle-hard-mode").onclick = async () => {
    const next = !state.profile.hard_mode;
    const res = await apiPost("/api/settings", { hard_mode: next });
    showToast(next ? "Hard Mode ACTIVATED 🔥" : "Switched to Standard Mode");
    onStateUpdate(res.state);
  };

  container.querySelector("#reset-app-btn").onclick = async () => {
    const res = await apiPost("/api/reset", {});
    showToast("Program reset. Welcome back to Day 1.");
    onStateUpdate(res.state);
  };
}

/* BIO-SYNC & TOOLS VIEW (Google Health / Fitbit Sync, Focus Timer, Breathing, Calories, Books) */
export function renderToolsView(container, state, onStateUpdate, onBack) {
  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;">
      <button id="tools-back" class="sq-icon-btn">←</button>
      <h1 class="display-font" style="font-size:22px;">Bio-Sync & Tools</h1>
    </div>
    <div class="segmented">
      <button class="seg-btn ${activeToolTab === "wellness" ? "active" : ""}" data-sub="wellness">Sync & Bio</button>
      <button class="seg-btn ${activeToolTab === "focus" ? "active" : ""}" data-sub="focus">Focus</button>
      <button class="seg-btn ${activeToolTab === "breath" ? "active" : ""}" data-sub="breath">Breathe</button>
      <button class="seg-btn ${activeToolTab === "books" ? "active" : ""}" data-sub="books">Books</button>
    </div>
    <div id="tool-body"></div>
  `;

  container.querySelector("#tools-back").onclick = onBack;
  container.querySelectorAll(".seg-btn").forEach((b) => {
    b.onclick = () => {
      activeToolTab = b.dataset.sub;
      renderToolsView(container, state, onStateUpdate, onBack);
    };
  });

  const body = container.querySelector("#tool-body");
  if (activeToolTab === "wellness") renderWellnessTool(body, state, onStateUpdate);
  else if (activeToolTab === "focus") renderFocusTool(body, state, onStateUpdate);
  else if (activeToolTab === "breath") renderBreathTool(body, state, onStateUpdate);
  else renderBooksTool(body, state, onStateUpdate);
}

function formatClock(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function renderFocusTool(container, state, onStateUpdate) {
  const totalSec = focusTimer.presetMinutes * 60;
  const pct = totalSec > 0 ? focusTimer.remainingSec / totalSec : 1;
  const circumference = 2 * Math.PI * 80;
  const offset = circumference * (1 - pct);
  const blocked = state.blocked_apps || [];

  container.innerHTML = `
    <div class="card" style="padding:10px;">
      <div class="wo-hero-banner" style="height:112px;background-image:url('/scenes/focus_desk.jpg');margin-bottom:10px;">
        <div class="section-header">
          <span class="wo-pill-white">● DEEP WORK</span>
          <span class="wo-pill-white">${state.wellness.focus_minutes} MIN LOGGED</span>
        </div>
        <div class="display-font" style="font-size:20px;">Focus Protocol</div>
      </div>
      <div class="timer-ring-wrap">
        <svg class="timer-svg" viewBox="0 0 180 180">
          <circle cx="90" cy="90" r="80" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="10"/>
          <circle id="focus-arc" cx="90" cy="90" r="80" fill="none" stroke="#2ea866" stroke-width="10"
            stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" />
        </svg>
        <div id="focus-clock" class="timer-time">${formatClock(focusTimer.remainingSec)}</div>
      </div>
      <div style="display:flex;gap:8px;justify-content:center;margin-bottom:12px;">
        ${[15, 25, 45, 60]
          .map(
            (m) =>
              `<button class="btn btn-sm ${focusTimer.presetMinutes === m ? "btn-orange" : "btn-ghost"}" data-preset="${m}">${m}m</button>`
          )
          .join("")}
      </div>
      <div style="display:flex;gap:8px;">
        <button id="focus-toggle" class="btn btn-orange" style="flex:2;">${focusTimer.running ? "⏸ Pause" : "▶ Start Deep Work"}</button>
        <button id="focus-complete-now" class="btn btn-cream" style="flex:1;">Finish (+XP)</button>
      </div>
    </div>

    <div class="card" style="margin-top:12px;">
      <div class="micro-label">🛡️ SCREEN BLOCKER CHECKLIST (${blocked.length} SHIELDED)</div>
      <div class="blocker-grid">
        ${DISTRACTING_APPS.map(
          (app) => `<button class="app-chip ${blocked.includes(app) ? "shielded" : ""}" data-app="${escapeHtml(app)}">
            ${blocked.includes(app) ? "🛡️ " : ""}${escapeHtml(app)}
          </button>`
        ).join("")}
      </div>
    </div>
  `;

  container.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.onclick = () => {
      if (focusTimer.running) return;
      focusTimer.presetMinutes = Number(btn.dataset.preset);
      focusTimer.remainingSec = focusTimer.presetMinutes * 60;
      renderFocusTool(container, state, onStateUpdate);
    };
  });

  container.querySelector("#focus-toggle").onclick = () => {
    if (focusTimer.running) {
      clearInterval(focusTimer.intervalId);
      focusTimer.running = false;
      renderFocusTool(container, state, onStateUpdate);
      return;
    }
    focusTimer.running = true;
    focusTimer.intervalId = setInterval(async () => {
      focusTimer.remainingSec = Math.max(0, focusTimer.remainingSec - 1);
      const clockEl = document.getElementById("focus-clock");
      if (clockEl) clockEl.textContent = formatClock(focusTimer.remainingSec);
      const arcEl = document.getElementById("focus-arc");
      if (arcEl) {
        const p = focusTimer.remainingSec / (focusTimer.presetMinutes * 60);
        arcEl.setAttribute("stroke-dashoffset", String(circumference * (1 - p)));
      }
      if (focusTimer.remainingSec === 0) {
        clearInterval(focusTimer.intervalId);
        focusTimer.running = false;
        focusTimer.remainingSec = focusTimer.presetMinutes * 60;
        const res = await apiPost("/api/focus/complete", { minutes: focusTimer.presetMinutes });
        showToast(`Deep Work complete! +${focusTimer.presetMinutes * 2} Focus XP`);
        onStateUpdate(res.state);
      }
    }, 1000);
    renderFocusTool(container, state, onStateUpdate);
  };

  container.querySelector("#focus-complete-now").onclick = async () => {
    clearInterval(focusTimer.intervalId);
    focusTimer.running = false;
    const elapsed = Math.max(5, Math.round((focusTimer.presetMinutes * 60 - focusTimer.remainingSec) / 60) || focusTimer.presetMinutes);
    focusTimer.remainingSec = focusTimer.presetMinutes * 60;
    const res = await apiPost("/api/focus/complete", { minutes: elapsed });
    showToast(`Logged ${elapsed}m Deep Work (+${Math.max(20, elapsed * 2)} XP)`);
    onStateUpdate(res.state);
  };

  container.querySelectorAll("[data-app]").forEach((chip) => {
    chip.onclick = async () => {
      const res = await apiPost("/api/blocker/toggle", { app: chip.dataset.app });
      onStateUpdate(res.state);
    };
  });
}

function renderBreathTool(container, state, onStateUpdate) {
  container.innerHTML = `
    <div class="card" style="padding:10px;">
      <div class="wo-hero-banner" style="height:112px;background-image:url('/scenes/meditate.jpg');margin-bottom:10px;">
        <div class="section-header">
          <span class="wo-pill-white">● BOX BREATHING 4-4-4-4</span>
          <span class="wo-pill-white">${state.wellness.meditation_minutes} MIN LOGGED</span>
        </div>
        <div class="display-font" style="font-size:20px;">Guided Mindfulness</div>
      </div>
      <div class="breath-orb-stage">
        <div id="breath-orb" class="breath-orb ${breathState.phaseClass}"></div>
        <div id="breath-label" style="font-size:14px;font-weight:800;">${escapeHtml(breathState.phaseText)}</div>
      </div>
      <div style="display:flex;gap:8px;">
        <button id="breath-toggle" class="btn btn-orange" style="flex:2;">${breathState.running ? "⏹ Stop" : "▶ Start Box Breathing"}</button>
        <button id="breath-finish" class="btn btn-cream" style="flex:1;">Log 5m (+XP)</button>
      </div>
    </div>
  `;

  container.querySelector("#breath-toggle").onclick = () => {
    if (breathState.running) {
      clearInterval(breathState.timerId);
      breathState.running = false;
      breathState.phaseClass = "";
      breathState.phaseText = "Paused";
      renderBreathTool(container, state, onStateUpdate);
      return;
    }
    breathState.running = true;
    const steps = [
      { cls: "inhale", text: "Inhale Slowly (4s)" },
      { cls: "hold", text: "Hold Breath (4s)" },
      { cls: "exhale", text: "Exhale Smoothly (4s)" },
      { cls: "", text: "Hold Empty (4s)" },
    ];
    let idx = 0;
    const applyStep = () => {
      const s = steps[idx % steps.length];
      breathState.phaseClass = s.cls;
      breathState.phaseText = s.text;
      const orb = document.getElementById("breath-orb");
      const lbl = document.getElementById("breath-label");
      if (orb) orb.className = `breath-orb ${s.cls}`;
      if (lbl) lbl.textContent = s.text;
      idx++;
    };
    applyStep();
    breathState.timerId = setInterval(applyStep, 4000);
    renderBreathTool(container, state, onStateUpdate);
  };

  container.querySelector("#breath-finish").onclick = async () => {
    clearInterval(breathState.timerId);
    breathState.running = false;
    breathState.phaseClass = "";
    breathState.phaseText = "Tap Start to Begin";
    const res = await apiPost("/api/meditation/complete", { minutes: 5, pattern: "Box Breathing" });
    showToast("Mindfulness logged! +30 Wisdom XP");
    onStateUpdate(res.state);
  };
}

function renderWellnessTool(container, state, onStateUpdate) {
  const waterMl = state.wellness.water_ml;
  const targetMl = state.profile.daily_water_target_ml || 2500;
  const waterPct = Math.min(100, Math.round((waterMl / targetMl) * 100));
  const steps = state.wellness.steps || 0;
  const stepTarget = state.profile.daily_steps_target || 8000;
  const stepsPct = Math.min(100, Math.round((steps / stepTarget) * 100));
  const calToday = state.computed.calories_today || 0;
  const calTarget = state.profile.daily_calorie_target || 2200;
  const baseBmr = state.computed.base_bmr || 1800;
  const activeKcal = state.computed.active_kcal || state.wellness.active_kcal || 0;
  const calBurnedTotal = state.computed.calories_burned_total || baseBmr + activeKcal;
  const netCalories = state.computed.net_calories ?? calToday - calBurnedTotal;
  const carbsToday = state.computed.carbs_today || 0;
  const fatToday = state.computed.fat_today || 0;
  const proteinToday = state.computed.protein_today || 0;
  const todayMeals = (state.wellness.meals || []).filter((m) => m.day === state.progress.current_day);
  const todaySleep = (state.wellness.sleep_logs || []).find((s) => s.day === state.progress.current_day);
  const sync = state.wellness.health_sync || {};
  const rewardsCatalog = state.computed.health_rewards_catalog || [];
  const rewardsClaimed = new Set(state.computed.health_rewards_today || []);
  const directives = state.computed.health_directives || [];
  const penaltyXpTotal = state.computed.health_penalty_xp || 0;
  const providers = [
    "Fitbit Air Fitness Tracker",
    "Google Health Connect",
    "Fitbit Charge / Versa",
    "Google Takeout Export",
  ];
  const currentProvider = providers.includes(selectedHealthProvider) ? selectedHealthProvider : providers[0];

  container.innerHTML = `
    <div class="card" style="padding:10px;">
      <div class="wo-hero-banner" style="height:112px;background-image:url('/scenes/rogue_hero.jpg');margin-bottom:10px;">
        <div class="section-header">
          <span class="wo-pill-white">● GOOGLE HEALTH / FITBIT AIR</span>
          <span class="wo-pill-white" style="color:${sync.auto_sync_enabled ? "#059669" : "#050806"};">${sync.auto_sync_enabled ? "● AUTO-SYNC ON" : "MANUAL"}</span>
        </div>
        <div class="display-font" style="font-size:20px;">Bio-Telemetry Auto-Sync</div>
      </div>
      <p class="muted" style="font-size:11.5px;margin-bottom:8px;">
        Import JSON/CSV exports from <strong>Fitbit Air</strong> or <strong>Google Health</strong>, drop files in <code>health_inbox/</code> (polled every 30s), or push via <code>/api/health/sync</code>. Synced stats automatically award rewards or assign daily penalty/recovery tasks.
      </p>
      <div style="margin-bottom:8px;">
        <label class="micro-label" for="health-provider-select" style="display:block;margin-bottom:4px;">SOURCE DEVICE / APP</label>
        <select id="health-provider-select" class="input" style="padding:8px 10px;font-size:12px;">
          ${providers
            .map((p) => `<option value="${escapeHtml(p)}" ${p === currentProvider ? "selected" : ""}>${escapeHtml(p)}</option>`)
            .join("")}
        </select>
      </div>
      <div class="metric-strip" style="margin-bottom:10px;">
        <div class="metric-tile">
          <div class="display-font" style="font-size:18px;">${state.wellness.heart_rate_bpm || 68}</div>
          <div class="micro-label" style="font-size:9px;">❤️ LIVE BPM</div>
        </div>
        <div class="metric-tile">
          <div class="display-font" style="font-size:18px;">${state.wellness.resting_hr_bpm || 60}</div>
          <div class="micro-label" style="font-size:9px;">🫀 RESTING HR</div>
        </div>
        <div class="metric-tile">
          <div class="display-font" style="font-size:18px;">${activeKcal}</div>
          <div class="micro-label" style="font-size:9px;">🔥 ACTIVE KCAL</div>
        </div>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:8px;">
        <button id="toggle-autosync-btn" class="btn btn-sm ${sync.auto_sync_enabled ? "btn-cream" : "btn-ghost"}" style="flex:1;">
          ${sync.auto_sync_enabled ? "🔄 Auto-Sync: ON" : "🔄 Auto-Sync: OFF"}
        </button>
        <button id="check-inbox-btn" class="btn btn-ghost btn-sm" style="flex:1;">📥 Check Inbox Now</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <label class="btn btn-ghost btn-sm btn-full" style="cursor:pointer;">
          📂 Import Fitbit Air / Google Health (JSON or CSV)
          <input id="health-file-input" type="file" accept=".json,.csv,application/json,text/csv" style="display:none;" />
        </label>
        <div style="display:flex;gap:8px;">
          <button id="health-sample-sync" class="btn btn-orange btn-sm" style="flex:1;">⚡ Peak Sync (Rewards)</button>
          <button id="health-penalty-sync" class="btn btn-danger btn-sm" style="flex:1;">⚠️ Low Sync (Penalties)</button>
        </div>
      </div>
      ${
        sync.last_synced_at
          ? `<div class="muted" style="font-size:10px;margin-top:8px;">Last synced: ${escapeHtml(sync.provider || currentProvider)} · ${escapeHtml(sync.last_synced_at.slice(0, 19).replace("T", " "))} UTC</div>`
          : ""
      }
    </div>

    <!-- Health Penalties & Adaptive Daily Tasks -->
    <div class="card" style="margin-top:12px;border-color:${penaltyXpTotal > 0 ? "rgba(239,68,68,0.65)" : "var(--border)"};">
      <div class="section-header" style="margin-bottom:8px;">
        <span class="micro-label" style="color:${penaltyXpTotal > 0 ? "#fca5a5" : "var(--emerald)"};">
          ${penaltyXpTotal > 0 ? "⚠️ HEALTH PENALTIES & ADAPTIVE TASKS" : "✅ HEALTH STATUS & DIRECTIVES"}
        </span>
        <span class="status-pill" style="border-color:${penaltyXpTotal > 0 ? "#ef4444" : "var(--emerald)"};color:${penaltyXpTotal > 0 ? "#fca5a5" : "#86efac"};">
          ${directives.length ? `${directives.length} Active${penaltyXpTotal ? ` (-${penaltyXpTotal} XP risk)` : ""}` : "All Clear"}
        </span>
      </div>
      ${
        directives.length
          ? `<div style="display:flex;flex-direction:column;gap:7px;">
              ${directives
                .map((d) => {
                  const isPen = d.kind === "penalty";
                  return `
                  <div style="background:${isPen ? "rgba(40,10,10,0.55)" : "rgba(16,36,25,0.75)"};border:1px solid ${isPen ? "rgba(239,68,68,0.7)" : "var(--emerald)"};border-radius:8px;padding:8px 10px;">
                    <div class="section-header" style="margin-bottom:2px;">
                      <div style="font-size:12px;font-weight:800;color:${isPen ? "#fecaca" : "#d1fae5"};">${isPen ? "⚠️" : "💚"} ${escapeHtml(d.title)}</div>
                      <span class="status-pill" style="font-size:9px;padding:2px 6px;border-color:${isPen ? "#ef4444" : "#34d399"};color:${isPen ? "#fca5a5" : "#86efac"};">
                        ${isPen ? `${d.xp_penalty} XP penalty` : "Recovery"}
                      </span>
                    </div>
                    <div class="muted" style="font-size:10.5px;">${escapeHtml(d.description)}</div>
                    <div style="font-size:10px;color:#c7dcd0;margin-top:3px;">Trigger: ${escapeHtml(d.reason)} · Added to Today tab (+${d.xp} XP if cleared)</div>
                  </div>`;
                })
                .join("")}
            </div>`
          : `<div class="muted" style="font-size:11.5px;">No penalty or recovery directives triggered today. Keep hitting your step, sleep, and calorie targets!</div>`
      }
    </div>

    <!-- Fitbit / Google Health Daily Rewards -->
    <div class="card card-gold" style="margin-top:12px;">
      <div class="section-header" style="margin-bottom:8px;">
        <span class="micro-label" style="color:var(--gold);">🎁 FITBIT & GOOGLE HEALTH REWARDS</span>
        <span class="status-pill">${rewardsClaimed.size}/${rewardsCatalog.length} Today</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:7px;">
        ${rewardsCatalog
          .map((rw) => {
            const got = rewardsClaimed.has(rw.id);
            return `
            <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(5,8,6,0.6);border:1px solid ${got ? "var(--gold)" : "var(--border)"};border-radius:7px;padding:8px 10px;opacity:${got ? 1 : 0.6};">
              <div>
                <div style="font-size:12px;font-weight:800;">${rw.icon} ${escapeHtml(rw.title)}</div>
                <div class="muted" style="font-size:10.5px;">${escapeHtml(rw.desc)}</div>
              </div>
              <span class="status-pill ${got ? "status-pill-orange" : ""}">${got ? `CLAIMED +${rw.xp} XP` : `+${rw.xp} XP`}</span>
            </div>`;
          })
          .join("")}
      </div>
    </div>

    <!-- Daily Calories Balance -->
    <div class="card" style="margin-top:12px;">
      <div class="section-header" style="margin-bottom:8px;">
        <span class="micro-label">🔥 DAILY CALORIES BALANCE</span>
        <span class="status-pill" style="border-color:${netCalories > 200 ? "#f59e0b" : "var(--emerald)"};color:${netCalories > 200 ? "#fde68a" : "#86efac"};">
          Net ${netCalories >= 0 ? "+" : ""}${netCalories} kcal
        </span>
      </div>
      <div class="metric-strip" style="margin-bottom:8px;">
        <div class="metric-tile">
          <div class="display-font" style="font-size:17px;">${calToday}</div>
          <div class="micro-label" style="font-size:8.5px;">CONSUMED</div>
        </div>
        <div class="metric-tile">
          <div class="display-font" style="font-size:17px;">${calBurnedTotal}</div>
          <div class="micro-label" style="font-size:8.5px;">BURNED (${baseBmr}+${activeKcal})</div>
        </div>
        <div class="metric-tile">
          <div class="display-font" style="font-size:17px;">${calTarget}</div>
          <div class="micro-label" style="font-size:8.5px;">TARGET</div>
        </div>
      </div>
      <div class="xp-track" style="margin-bottom:8px;">
        <div class="xp-fill" style="width:${Math.min(100, Math.round((calToday / Math.max(1, calTarget)) * 100))}%;background:${calToday > calTarget + 400 ? "#ef4444" : "var(--emerald)"};"></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:#c7dcd0;">
        <span>🥩 Protein: <strong>${proteinToday}g</strong></span>
        <span>🍚 Carbs: <strong>${carbsToday}g</strong></span>
        <span>🥑 Fat: <strong>${fatToday}g</strong></span>
      </div>
    </div>

    <div class="card" style="margin-top:12px;padding:10px;">
      <div class="wo-hero-banner" style="height:96px;background-image:url('/scenes/run.jpg');margin-bottom:10px;">
        <div class="section-header">
          <span class="wo-pill-white">● ${steps.toLocaleString()} / ${stepTarget.toLocaleString()} STEPS</span>
          <span class="wo-pill-white">${state.wellness.distance_km} KM</span>
        </div>
        <div class="display-font" style="font-size:18px;">Steps & Movement</div>
      </div>
      <div class="xp-track" style="margin-bottom:8px;"><div class="xp-fill" style="width:${stepsPct}%;background:var(--emerald);"></div></div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-cream btn-sm" style="flex:1;" data-steps="2000">+2,000 Steps</button>
        <button class="btn btn-ghost btn-sm" style="flex:1;" data-steps="4000">+4,000 Steps</button>
      </div>
    </div>

    <div class="card" style="margin-top:12px;padding:10px;">
      <div class="wo-hero-banner" style="height:96px;background-image:url('/scenes/nutrition.jpg');margin-bottom:10px;">
        <div class="section-header">
          <span class="wo-pill-white">● ${calToday} / ${calTarget} KCAL</span>
          <span class="wo-pill-white">${proteinToday}G PROTEIN</span>
        </div>
        <div class="display-font" style="font-size:18px;">Food Log & Calorie Tracker</div>
      </div>
      <div style="display:grid;grid-template-columns:1.2fr 1.8fr 0.9fr;gap:6px;margin-bottom:8px;">
        <select id="meal-slot" class="input" style="padding:8px 6px;font-size:11.5px;">
          <option value="Breakfast">Breakfast</option>
          <option value="Lunch">Lunch</option>
          <option value="Dinner">Dinner</option>
          <option value="Snack">Snack</option>
        </select>
        <input id="meal-desc" class="input" placeholder="e.g. Grilled chicken salad" />
        <input id="meal-kcal" class="input" type="number" placeholder="kcal" />
      </div>
      <button id="meal-save" class="btn btn-orange btn-sm btn-full">LOG MEAL (+15 XP)</button>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
        ${MEAL_PRESETS.map(
          (p) => `<button class="app-chip" data-meal-preset="${escapeHtml(p.label)}" data-meal-kcal="${p.calories}">${escapeHtml(p.label)}</button>`
        ).join("")}
      </div>
      ${
        todayMeals.length
          ? `<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;display:flex;flex-direction:column;gap:6px;">
              ${todayMeals
                .map(
                  (m) => `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--surface-2);border:1px solid var(--border);border-radius:6px;padding:6px 8px;font-size:11.5px;">
                  <div style="min-width:0;flex:1;">
                    <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                      <span class="muted" style="font-size:9.5px;text-transform:uppercase;">${escapeHtml(m.slot || "Meal")} · </span>${escapeHtml(m.name)}
                    </div>
                    <div class="muted" style="font-size:10px;">${m.calories} kcal · ${m.protein}g P · ${m.carbs || 0}g C · ${m.fat || 0}g F</div>
                  </div>
                  <button class="sq-icon-btn" style="width:26px;height:26px;font-size:11px;flex-shrink:0;" data-del-meal="${escapeHtml(m.id || m.name)}" title="Delete meal">✕</button>
                </div>`
                )
                .join("")}
            </div>`
          : `<div class="muted" style="font-size:11px;margin-top:8px;">No meals logged today yet.</div>`
      }
    </div>

    <div class="card" style="margin-top:12px;padding:10px;">
      <div class="wo-hero-banner" style="height:96px;background-image:url('/scenes/sleep.jpg');margin-bottom:10px;">
        <div class="section-header">
          <span class="wo-pill-white">● ${(waterMl / 1000).toFixed(1)}L / ${(targetMl / 1000).toFixed(1)}L WATER</span>
          <span class="wo-pill-white">${todaySleep ? `${todaySleep.hours}H SLEEP` : "RECOVERY"}</span>
        </div>
        <div class="display-font" style="font-size:18px;">Hydration & Sleep Tracker</div>
      </div>
      <div class="xp-track" style="margin-bottom:8px;"><div class="xp-fill" style="width:${waterPct}%;background:#38bdf8;"></div></div>
      <div style="display:flex;gap:8px;margin-bottom:10px;">
        <button class="btn btn-cream btn-sm" style="flex:1;" data-water="250">+250ml Water</button>
        <button class="btn btn-ghost btn-sm" style="flex:1;" data-water="500">+500ml Bottle</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
        <input id="sl-hrs" class="input" type="number" step="0.5" value="${todaySleep ? todaySleep.hours : 7.5}" />
        <select id="sl-qual" class="input">
          <option value="5" ${todaySleep?.quality === 5 ? "selected" : ""}>Quality: 5/5</option>
          <option value="4" ${!todaySleep || todaySleep?.quality === 4 ? "selected" : ""}>Quality: 4/5</option>
          <option value="3" ${todaySleep?.quality === 3 ? "selected" : ""}>Quality: 3/5</option>
          <option value="2" ${todaySleep?.quality === 2 ? "selected" : ""}>Quality: 2/5</option>
        </select>
      </div>
      <button id="sl-save" class="btn btn-ghost btn-sm btn-full">Log Sleep (+20 XP & +15% Recovery)</button>
    </div>
  `;

  container.querySelector("#health-provider-select").onchange = (e) => {
    selectedHealthProvider = e.target.value;
  };

  container.querySelector("#toggle-autosync-btn").onclick = async () => {
    const res = await apiPost("/api/health/autosync/config", { auto_sync_enabled: !sync.auto_sync_enabled });
    showToast(res.state.wellness.health_sync.auto_sync_enabled ? "Google Health Auto-Sync Enabled" : "Auto-Sync Paused");
    onStateUpdate(res.state);
  };

  container.querySelector("#check-inbox-btn").onclick = async () => {
    const res = await apiPost("/api/health/autosync", {});
    const files = res.meta?.files_processed || 0;
    const rewards = res.meta?.rewards_unlocked || [];
    showToast(files > 0 ? `Auto-synced ${files} file(s)! ${rewards.length} reward(s) unlocked!` : "Checked health_inbox/ — no new files");
    onStateUpdate(res.state);
  };

  container.querySelector("#health-file-input").onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = file.name.toLowerCase().endsWith(".csv") ? parseHealthCsv(raw) : JSON.parse(raw);
      parsed.provider = parsed.provider || selectedHealthProvider;
      const res = await apiPost("/api/health/sync", parsed);
      const rewards = res.meta?.rewards_unlocked || [];
      const penalties = res.meta?.penalties_count || 0;
      showToast(
        `Imported ${file.name}!${rewards.length ? ` +${rewards.length} Reward(s)` : ""}${penalties ? ` · ${penalties} Penalty Task(s)` : ""}`
      );
      onStateUpdate(res.state);
    } catch (err) {
      showToast(`Invalid file: ${err.message}`, "penalty");
    }
  };

  container.querySelector("#health-sample-sync").onclick = async () => {
    const res = await apiPost("/api/health/sync", {
      provider: selectedHealthProvider,
      steps: 10420,
      calories_burned: 2420,
      heart_rate_bpm: 72,
      resting_hr_bpm: 57,
      sleep_hours: 7.8,
      sleep_quality: 5,
      water_ml: 2500,
    });
    const ticked = res.meta?.auto_ticked || [];
    const rewards = res.meta?.rewards_unlocked || [];
    showToast(`Synced! ${ticked.length} quest(s) ticked • ${rewards.length} reward(s) unlocked 🏆`);
    onStateUpdate(res.state);
  };

  container.querySelector("#health-penalty-sync").onclick = async () => {
    const res = await apiPost("/api/health/sync", {
      provider: selectedHealthProvider,
      steps: 2150,
      calories_burned: 1920,
      heart_rate_bpm: 84,
      resting_hr_bpm: 76,
      sleep_hours: 5.2,
      sleep_quality: 2,
      water_ml: 750,
    });
    const penalties = res.meta?.penalties_count || 0;
    showToast(`Low bio-stats synced! ${penalties} penalty task(s) assigned on Today tab ⚠️`, "penalty");
    onStateUpdate(res.state);
  };

  container.querySelectorAll("[data-steps]").forEach((btn) => {
    btn.onclick = async () => {
      const res = await apiPost("/api/wellness/steps", { delta_steps: Number(btn.dataset.steps) });
      showToast(res.meta?.xp_delta > 0 ? `Steps Quest Auto-Ticked! +${res.meta.xp_delta} XP` : "Steps synced!");
      onStateUpdate(res.state);
    };
  });

  container.querySelector("#meal-save").onclick = async () => {
    const name = container.querySelector("#meal-desc").value.trim();
    if (!name) return;
    const kcal = container.querySelector("#meal-kcal").value;
    const slot = container.querySelector("#meal-slot").value;
    const res = await apiPost("/api/wellness/meal", { name, slot, calories: kcal ? Number(kcal) : null });
    showToast(`Logged ${name} (${slot}) +15 XP`);
    onStateUpdate(res.state);
  };

  container.querySelectorAll("[data-meal-preset]").forEach((btn) => {
    btn.onclick = async () => {
      const slot = container.querySelector("#meal-slot")?.value || "Meal";
      const res = await apiPost("/api/wellness/meal", {
        name: btn.dataset.mealPreset,
        slot,
        calories: Number(btn.dataset.mealKcal),
      });
      showToast(`Logged ${btn.dataset.mealPreset} (+15 XP)`);
      onStateUpdate(res.state);
    };
  });

  container.querySelectorAll("[data-del-meal]").forEach((btn) => {
    btn.onclick = async () => {
      const res = await apiPost("/api/wellness/meal/delete", { meal_id: btn.dataset.delMeal });
      showToast("Removed meal entry");
      onStateUpdate(res.state);
    };
  });

  container.querySelectorAll("[data-water]").forEach((btn) => {
    btn.onclick = async () => {
      const res = await apiPost("/api/wellness/water", { delta_ml: Number(btn.dataset.water) });
      if (res.meta?.xp_delta > 0) showToast(`Hydration Quest Auto-Ticked! +${res.meta.xp_delta} XP`);
      onStateUpdate(res.state);
    };
  });

  container.querySelector("#sl-save").onclick = async () => {
    const res = await apiPost("/api/wellness/sleep", {
      hours: Number(container.querySelector("#sl-hrs").value || 7.5),
      quality: Number(container.querySelector("#sl-qual").value || 4),
    });
    showToast("Sleep logged! +20 XP & Muscle Recovery boosted");
    onStateUpdate(res.state);
  };
}

function renderBooksTool(container, state, onStateUpdate) {
  const readSet = new Set(state.read_books || []);
  const bookScenes = ["/scenes/read.jpg", "/scenes/focus_desk.jpg", "/scenes/rogue_hero.jpg", "/scenes/pushups.jpg", "/scenes/meditate.jpg"];
  container.innerHTML = `
    <div class="section-header" style="margin-bottom:8px;">
      <span class="display-font" style="font-size:18px;">Book Summaries</span>
      <span class="status-pill">${readSet.size}/${BOOK_SUMMARIES.length} Read</span>
    </div>
    <div style="display:flex;flex-direction:column;gap:10px;">
      ${BOOK_SUMMARIES.map((b, idx) => {
        const isRead = readSet.has(b.id);
        return `
        <div class="quest-banner-card ${isRead ? "is-done" : ""}" style="min-height:96px;background-image:url('${bookScenes[idx % bookScenes.length]}');" data-book="${b.id}">
          <div class="section-header">
            <span class="quest-streak-badge">${b.readTime} · +35 XP</span>
            <span class="wo-pill-white">${isRead ? "READ ✓" : "SUMMARY"}</span>
          </div>
          <div class="quest-bottom-row" style="margin-top:14px;">
            <div>
              <div class="quest-banner-title" style="font-size:16px;">${escapeHtml(b.title)}</div>
              <div class="quest-banner-meta"><span>By ${escapeHtml(b.author)}</span></div>
            </div>
            <button class="sq-icon-btn" style="background:rgba(255,255,255,0.18);color:#fff;">&gt;</button>
          </div>
        </div>`;
      }).join("")}
    </div>
  `;

  container.querySelectorAll("[data-book]").forEach((btn) => {
    btn.onclick = () => {
      const book = BOOK_SUMMARIES.find((x) => x.id === btn.dataset.book);
      const already = readSet.has(book.id);
      openModal(`
        <div class="section-header" style="margin-bottom:10px;">
          <span class="display-font" style="font-size:18px;">${escapeHtml(book.title)}</span>
          <button id="b-close" class="sq-icon-btn">✕</button>
        </div>
        <div class="muted" style="margin-bottom:12px;">By ${escapeHtml(book.author)} • +35 Wisdom XP</div>
        <ul style="padding-left:18px;display:flex;flex-direction:column;gap:8px;font-size:13px;line-height:1.5;margin-bottom:16px;">
          ${book.takeaways.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}
        </ul>
        <button id="b-mark" class="btn btn-orange btn-full" ${already ? "disabled" : ""}>
          ${already ? "Already Completed ✓" : "Complete Summary (+35 XP)"}
        </button>
      `);
      document.getElementById("b-close").onclick = closeModal;
      document.getElementById("b-mark").onclick = async () => {
        const res = await apiPost("/api/books/read", { book_id: book.id });
        closeModal();
        showToast(`Completed '${book.title}' (+35 Wisdom XP)`);
        onStateUpdate(res.state);
      };
    };
  });
}
