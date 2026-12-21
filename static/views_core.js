import { ASSESSMENT_QUESTIONS, GOALS, TRAIT_META } from "./data.js";
import { apiPost, closeModal, escapeHtml, openModal, showLevelUpCelebration, showToast, spawnXpBurst } from "./api.js";

const ANIME_PREVIEW = [
  { id: "shadow_hunter", name: "Jinwoo Voss", title: "Shadow Monarch", img: "/avatars/shadow_hunter.jpg" },
  { id: "bald_hero", name: "Caped Hero", title: "One-Punch Legend", img: "/avatars/bald_hero.jpg" },
  { id: "saiyan_striker", name: "Kakarot Flare", title: "Gravity Striker", img: "/avatars/saiyan_striker.jpg" },
  { id: "taijutsu_leaf", name: "Gai Senpuu", title: "Eight Gates Runner", img: "/avatars/taijutsu_leaf.jpg" },
  { id: "forest_ronin", name: "Kuro Hayashi", title: "Forest Ronin", img: "/avatars/forest_ronin.jpg" },
  { id: "jade_kunoichi", name: "Yuki Midori", title: "Jade Kunoichi", img: "/avatars/jade_kunoichi.jpg" },
  { id: "crimson_valkyrie", name: "Akira Vance", title: "Crimson Valkyrie", img: "/avatars/crimson_valkyrie.jpg" },
  { id: "cyber_striker", name: "Ren Kurosawa", title: "Cyber Striker", img: "/avatars/cyber_striker.jpg" },
  { id: "titan_monk", name: "Sora Kenji", title: "Awakened Monk", img: "/avatars/titan_monk.jpg" },
];

const onboardingDraft = {
  step: 0,
  name: "",
  avatar_id: "shadow_hunter",
  goal: GOALS[0].id,
  hard_mode: false,
  answers: { sleep: 3, water: 3, exercise: 2, focus: 2, screen: 2, hygiene: 3, reading: 2 },
};

let todayFilter = "todos"; // 'todos' | 'done' | 'skipped'
let ratingTab = "current"; // 'current' | 'day1' | 'day66'
let deepAnalysisOpen = false;

export function renderOnboarding(container, onDone) {
  const { step } = onboardingDraft;

  if (step === 0) {
    container.innerHTML = `
      <div style="text-align:center;padding:10px 4px 4px;">
        <div class="display-font" style="font-size:28px;color:var(--orange);">66日間 • LIFE RESET</div>
        <p class="muted" style="margin-top:4px;">Select your Anime Hunter Avatar & begin your 66-day transformation.</p>
      </div>
      <div class="card">
        <div class="micro-label" style="margin-bottom:8px;">1. Choose Your Anime Character</div>
        <div class="avatar-grid">
          ${ANIME_PREVIEW.map(
            (a) => `
            <button class="avatar-card ${onboardingDraft.avatar_id === a.id ? "selected" : ""}" data-avatar="${a.id}">
              <img src="${a.img}" alt="${escapeHtml(a.name)}" />
              <div style="font-size:13px;font-weight:800;">${escapeHtml(a.name)}</div>
              <div class="muted" style="font-size:11px;">${escapeHtml(a.title)}</div>
            </button>`
          ).join("")}
        </div>

        <label class="micro-label" style="display:block;margin:14px 0 6px;">Your Challenger Name</label>
        <input id="ob-name" class="input" placeholder="e.g. Kaito" value="${escapeHtml(onboardingDraft.name)}" />

        <div class="micro-label" style="margin:14px 0 4px;">2. Primary 66-Day Goal</div>
        <div class="option-grid">
          ${GOALS.map(
            (g) => `
            <button class="option-card ${onboardingDraft.goal === g.id ? "selected" : ""}" data-goal="${escapeHtml(g.id)}">
              <div>
                <div style="font-weight:800;font-size:14px;">${escapeHtml(g.id)}</div>
                <div class="muted" style="font-size:12px;">${escapeHtml(g.desc)}</div>
              </div>
              <span>${onboardingDraft.goal === g.id ? "✓" : ""}</span>
            </button>`
          ).join("")}
        </div>
        <button id="ob-next-0" class="btn btn-orange btn-full" style="margin-top:16px;">Start Lifestyle Scan →</button>
      </div>
    `;

    container.querySelectorAll("[data-avatar]").forEach((btn) => {
      btn.onclick = () => {
        onboardingDraft.name = container.querySelector("#ob-name").value;
        onboardingDraft.avatar_id = btn.dataset.avatar;
        renderOnboarding(container, onDone);
      };
    });
    container.querySelectorAll("[data-goal]").forEach((btn) => {
      btn.onclick = () => {
        onboardingDraft.name = container.querySelector("#ob-name").value;
        onboardingDraft.goal = btn.dataset.goal;
        renderOnboarding(container, onDone);
      };
    });
    container.querySelector("#ob-next-0").onclick = () => {
      onboardingDraft.name = container.querySelector("#ob-name").value.trim() || "Challenger";
      onboardingDraft.step = 1;
      renderOnboarding(container, onDone);
    };
    return;
  }

  if (step === 1) {
    container.innerHTML = `
      <div class="card">
        <div class="section-header" style="margin-bottom:6px;">
          <span class="display-font" style="font-size:18px;">Lifestyle Assessment</span>
          <span class="status-pill status-pill-orange">Step 2 / 3</span>
        </div>
        <p class="muted" style="margin-bottom:12px;">Rate your Day 1 baseline (1 = Needs Reset, 5 = Dialed In).</p>
        ${ASSESSMENT_QUESTIONS.map(
          (q) => `
          <div style="margin-bottom:14px;">
            <div style="font-size:13px;font-weight:800;">${q.title}</div>
            <div class="muted" style="font-size:12px;">${q.prompt}</div>
            <div class="rating-row">
              ${[1, 2, 3, 4, 5]
                .map(
                  (n) => `<button class="rate-btn ${onboardingDraft.answers[q.key] === n ? "selected" : ""}" data-q="${q.key}" data-val="${n}">${n}</button>`
                )
                .join("")}
            </div>
            <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-muted);margin-top:3px;">
              <span>${q.low}</span><span>${q.high}</span>
            </div>
          </div>`
        ).join("")}
        <div style="display:flex;gap:8px;margin-top:8px;">
          <button id="ob-back-1" class="btn btn-ghost" style="flex:1;">← Back</button>
          <button id="ob-next-1" class="btn btn-orange" style="flex:2;">Choose Mode →</button>
        </div>
      </div>
    `;

    container.querySelectorAll(".rate-btn").forEach((btn) => {
      btn.onclick = () => {
        onboardingDraft.answers[btn.dataset.q] = Number(btn.dataset.val);
        renderOnboarding(container, onDone);
      };
    });
    container.querySelector("#ob-back-1").onclick = () => {
      onboardingDraft.step = 0;
      renderOnboarding(container, onDone);
    };
    container.querySelector("#ob-next-1").onclick = () => {
      onboardingDraft.step = 2;
      renderOnboarding(container, onDone);
    };
    return;
  }

  container.innerHTML = `
    <div class="card">
      <div class="section-header" style="margin-bottom:6px;">
        <span class="display-font" style="font-size:18px;">Accountability Mode</span>
        <span class="status-pill status-pill-orange">Step 3 / 3</span>
      </div>
      <div class="option-grid">
        <button class="option-card ${!onboardingDraft.hard_mode ? "selected" : ""}" data-mode="standard">
          <div>
            <div style="font-weight:800;font-size:14px;">Standard Protocol</div>
            <div class="muted" style="font-size:12px;">Complete 50%+ daily quests to keep your streak.</div>
          </div>
          <span>${!onboardingDraft.hard_mode ? "✓" : ""}</span>
        </button>

        <button class="option-card ${onboardingDraft.hard_mode ? "selected" : ""}" data-mode="hard">
          <div>
            <div style="font-weight:800;font-size:14px;color:#fca5a5;">🔥 Hard Mode</div>
            <div class="muted" style="font-size:12px;">100% quests required daily or streak resets + -60 XP.</div>
          </div>
          <span>${onboardingDraft.hard_mode ? "✓" : ""}</span>
        </button>
      </div>

      <div style="display:flex;gap:8px;margin-top:16px;">
        <button id="ob-back-2" class="btn btn-ghost" style="flex:1;">← Back</button>
        <button id="ob-launch" class="btn btn-orange" style="flex:2;">Awaken Hunter & Start 🚀</button>
      </div>
    </div>
  `;

  container.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.onclick = () => {
      onboardingDraft.hard_mode = btn.dataset.mode === "hard";
      renderOnboarding(container, onDone);
    };
  });
  container.querySelector("#ob-back-2").onclick = () => {
    onboardingDraft.step = 1;
    renderOnboarding(container, onDone);
  };
  container.querySelector("#ob-launch").onclick = async () => {
    const res = await apiPost("/api/onboarding", onboardingDraft);
    showToast(`System Awakened: Welcome ${res.state.profile.name}!`);
    onDone(res.state);
  };
}

function resolveQuestScene(q) {
  const t = `${q.title || ""} ${q.description || ""} ${q.pillar || ""}`.toLowerCase();
  if (/shower|cold/.test(t)) return "/scenes/cold_shower.jpg";
  if (/water|hydrat|drink/.test(t)) return "/scenes/water.jpg";
  if (/protein|meal|food|calorie|nutrition|sugar/.test(t)) return "/scenes/nutrition.jpg";
  if (/pull|back|row/.test(t)) return "/scenes/pull_workout.jpg";
  if (/push|bench|lift|strength|gym|workout|condition/.test(t)) return "/scenes/pushups.jpg";
  if (/run|step|walk|km|cardio|jog/.test(t)) return "/scenes/run.jpg";
  if (/read|book|page|knowledge|learn/.test(t)) return "/scenes/read.jpg";
  if (/meditat|breath|zen|calm/.test(t)) return "/scenes/meditate.jpg";
  if (/sleep|bed|lights out|wake/.test(t)) return "/scenes/sleep.jpg";
  if (/detox|screen|phone|dopamine|scroll/.test(t)) return "/scenes/rogue_hero.jpg";
  return q.scene || "/scenes/focus_desk.jpg";
}

/* SCREEN 1: DAY X / 66 (matches Screenshot 1) */
export function renderTodayView(container, state, onStateUpdate) {
  const day = state.progress.current_day;
  const quests = state.computed.today_quests || [];
  const todoQuests = quests.filter((q) => !q.completed && !q.skipped);
  const doneQuests = quests.filter((q) => q.completed);
  const skippedQuests = quests.filter((q) => q.skipped);

  const visibleList =
    todayFilter === "done" ? doneQuests : todayFilter === "skipped" ? skippedQuests : todoQuests;

  container.innerHTML = `
    <div class="day-hero-row">
      <div>
        <span class="day-big-title">DAY ${day}</span><span class="day-big-slash">/ 66</span>
        <div class="muted" style="margin-top:4px;">You're doing great. Keep going!</div>
      </div>
      <div style="display:flex;gap:6px;">
        <button id="prev-day-btn" class="sq-icon-btn" title="Previous Day">&lt;</button>
        <button id="next-day-btn" class="sq-icon-btn" title="Next Day">&gt;</button>
      </div>
    </div>

    <div class="filter-bar">
      <div class="filter-tabs">
        <button class="filter-tab ${todayFilter === "todos" ? "active" : ""}" data-filter="todos">To-dos ${todoQuests.length}</button>
        <button class="filter-tab ${todayFilter === "done" ? "active" : ""}" data-filter="done">Done ${doneQuests.length}</button>
        <button class="filter-tab ${todayFilter === "skipped" ? "active" : ""}" data-filter="skipped">Skipped ${skippedQuests.length}</button>
      </div>
      <button id="add-quest-btn" class="sq-icon-btn" title="Add Quest" style="font-size:18px;font-weight:800;">+</button>
    </div>

    <div style="display:flex;flex-direction:column;gap:12px;">
      ${
        visibleList.length
          ? visibleList
              .map((q) => {
                const progressPct = q.completed ? 100 : q.id === "q_exercise" ? Math.min(95, Math.round((state.wellness.steps / (q.scaled_target || 7000)) * 100)) : q.id === "q_water" ? Math.min(95, Math.round((state.wellness.water_ml / ((q.scaled_target || 2) * 1000)) * 100)) : 28;
                const progressText =
                  q.id === "q_exercise"
                    ? `${state.wellness.steps} / ${q.scaled_target || 7000} ${q.scale_unit || "steps"}`
                    : q.scaled_target !== undefined
                    ? `${q.completed ? q.scaled_target : 0} / ${q.scaled_target} ${q.scale_unit || ""}`
                    : q.description;
                const sceneImg = resolveQuestScene(q);
                const isPenalty = q.is_health_directive && q.kind === "penalty";
                const badgeText = isPenalty
                  ? `⚠️ PENALTY TASK • ${q.xp_penalty} XP IF MISSED`
                  : q.is_health_directive
                  ? `💚 RECOVERY TASK • ${q.reason || "Health Sync"}`
                  : q.is_daily_challenge
                  ? `⚡ DAY ${day} CHALLENGE • +${q.scaled_xp} XP`
                  : `🔥 ${q.quest_streak || 1}d`;
                return `
                <div class="quest-banner-card ${q.completed ? "is-done" : ""} ${isPenalty ? "is-penalty" : ""}" style="background-image:url('${escapeHtml(sceneImg)}');${q.is_daily_challenge ? "border-color:rgba(46,168,102,0.85);" : ""}" data-qid="${escapeHtml(q.id)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span class="quest-streak-badge ${isPenalty ? "penalty-badge" : ""}">${badgeText}</span>
                    <button class="btn btn-sm btn-ghost skip-btn" data-skip="${escapeHtml(q.id)}" style="padding:2px 8px;font-size:10px;opacity:0.85;">
                      ${q.skipped ? "Restore" : "Skip"}
                    </button>
                  </div>
                  <div class="quest-bottom-row">
                    <div>
                      <div class="quest-banner-title">${escapeHtml(q.title)}</div>
                      <div class="quest-banner-meta">
                        <span>⇄ ${escapeHtml(q.frequency || "Daily")}</span>
                        <span>|</span>
                        <span>📶 ${escapeHtml(q.difficulty || "Medium")}</span>
                        <span>|</span>
                        <span>${escapeHtml(progressText)}</span>
                      </div>
                    </div>
                    <button class="quest-sq-check" data-check="${escapeHtml(q.id)}">${q.completed ? "✓" : "✓"}</button>
                  </div>
                  <div class="quest-edge-progress">
                    <div class="quest-edge-fill" style="width:${progressPct}%;"></div>
                  </div>
                </div>`;
              })
              .join("")
          : `<div class="card" style="text-align:center;padding:24px;">
              <div style="font-weight:800;margin-bottom:4px;">No quests in ${todayFilter.toUpperCase()}</div>
              <div class="muted">Tap + to add a new daily quest or switch tabs above.</div>
            </div>`
      }
    </div>

    <button id="advance-day-btn" class="btn btn-orange btn-full" style="margin-top:4px;">
      ${day >= 66 ? "66-DAY RESET COMPLETE 🏆" : `COMPLETE DAY ${day} & ADVANCE →`}
    </button>
  `;

  container.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.onclick = () => {
      todayFilter = btn.dataset.filter;
      renderTodayView(container, state, onStateUpdate);
    };
  });

  container.querySelector("#prev-day-btn").onclick = async () => {
    if (day <= 1) return;
    const res = await apiPost("/api/day/select", { day: day - 1 });
    onStateUpdate(res.state);
  };

  container.querySelector("#next-day-btn").onclick = async () => {
    if (day >= 66) return;
    const res = await apiPost("/api/day/select", { day: day + 1 });
    onStateUpdate(res.state);
  };

  container.querySelectorAll("[data-skip]").forEach((btn) => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      const res = await apiPost("/api/quests/skip", { quest_id: btn.dataset.skip });
      onStateUpdate(res.state);
    };
  });

  container.querySelectorAll("[data-qid]").forEach((cardEl) => {
    cardEl.onclick = async (e) => {
      if (e.target.closest("[data-skip]")) return;
      const res = await apiPost("/api/quests/toggle", { quest_id: cardEl.dataset.qid });
      if (res.meta?.xp_delta > 0) {
        spawnXpBurst(`+${res.meta.xp_delta} XP`, e.clientX, e.clientY);
        showToast(`+${res.meta.xp_delta} XP Earned`);
      }
      if (res.meta?.leveled_up) {
        showLevelUpCelebration(res.meta.new_level, res.state.computed.avatar);
      }
      onStateUpdate(res.state);
    };
  });

  container.querySelector("#add-quest-btn").onclick = () => {
    openModal(`
      <div class="section-header" style="margin-bottom:12px;">
        <span class="display-font" style="font-size:17px;">New Daily Quest</span>
        <button id="m-close" class="sq-icon-btn">✕</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <input id="cq-title" class="input" placeholder="e.g. Run 5km or Cold Shower" />
        <input id="cq-desc" class="input" placeholder="Target (e.g. 5km / 10 min)" />
        <select id="cq-trait" class="input">
          <option value="discipline">Stat: Discipline</option>
          <option value="strength">Stat: Strength</option>
          <option value="focus">Stat: Focus</option>
          <option value="wisdom">Stat: Wisdom</option>
          <option value="confidence">Stat: Confidence</option>
        </select>
        <input id="cq-xp" class="input" type="number" min="10" max="100" value="35" />
        <button id="cq-save" class="btn btn-orange btn-full">ADD QUEST</button>
      </div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("cq-save").onclick = async () => {
      const title = document.getElementById("cq-title").value.trim();
      if (!title) return;
      const res = await apiPost("/api/quests/add", {
        title,
        description: document.getElementById("cq-desc").value,
        trait: document.getElementById("cq-trait").value,
        xp: Number(document.getElementById("cq-xp").value || 35),
      });
      closeModal();
      showToast(`Added: ${title}`);
      onStateUpdate(res.state);
    };
  };

  container.querySelector("#advance-day-btn").onclick = async () => {
    const res = await apiPost("/api/day/advance", {});
    if (res.meta?.penalty) showToast(`Hard Mode Penalty on Day ${day} (-60 XP)`, "penalty");
    else if (res.meta?.passed) showToast(`Day ${day} Cleared! Muscles recovered +35%`);
    else showToast(`Day ${day} missed. Streak reset.`, "penalty");
    onStateUpdate(res.state);
  };
}

/* SCREEN 2: YOUR RATING (matches Screenshot 2) */
export function renderRatingView(container, state, onBack) {
  const lv = state.computed.level_info;
  const totalXp = state.progress.total_xp;
  const day1Stats = state.day1_stats || state.stats;

  const displayedStats =
    ratingTab === "day1"
      ? day1Stats
      : ratingTab === "day66"
      ? Object.fromEntries(Object.entries(state.stats).map(([k, v]) => [k, Math.min(999, Math.round(v * 2.4 + 45))]))
      : Object.fromEntries(Object.entries(state.stats).map(([k, v]) => [k, Math.round(v * 2.2)]));

  const displayedLevel = ratingTab === "day1" ? 1 : ratingTab === "day66" ? Math.max(33, lv.level + 28) : lv.level;
  const displayedXp = ratingTab === "day1" ? 0 : ratingTab === "day66" ? Math.max(235500, totalXp * 40) : totalXp;
  const fillBlocks = ratingTab === "day1" ? 1 : ratingTab === "day66" ? 23 : Math.max(1, Math.min(24, Math.round((lv.level_xp / lv.next_level_xp) * 24)));

  const rows = [
    { key: "wisdom", icon: "⌚", color: "#a855f7", label: "WISDOM" },
    { key: "confidence", icon: "🛡️", color: "#10b981", label: "CONFIDENCE" },
    { key: "strength", icon: "♦️", color: "#ef4444", label: "STRENGTH" },
    { key: "discipline", icon: "🔒", color: "#38bdf8", label: "DISCIPLINE" },
    { key: "focus", icon: "🎯", color: "#22d3ee", label: "FOCUS" },
  ];

  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;">
      <button id="rating-back" class="sq-icon-btn">←</button>
    </div>
    <h1 class="display-font" style="font-size:32px;margin-top:2px;">Your Rating</h1>

    <div class="rating-tabs">
      <button class="rating-tab ${ratingTab === "current" ? "active" : ""}" data-rtab="current">Current rating</button>
      <button class="rating-tab ${ratingTab === "day1" ? "active" : ""}" data-rtab="day1">Day 1 rating</button>
      <button class="rating-tab ${ratingTab === "day66" ? "active" : ""}" data-rtab="day66">Day 66</button>
    </div>

    <div class="card">
      <div class="section-header">
        <div class="level-notched-badge">
          <div class="display-font" style="font-size:32px;line-height:1;">${displayedLevel}</div>
          <div class="micro-label" style="color:#fff;margin-top:2px;">LEVEL</div>
        </div>
        <div style="text-align:right;">
          <div class="display-font" style="font-size:28px;">${displayedXp.toLocaleString()}</div>
          <div class="muted" style="font-size:11px;">XP earned</div>
        </div>
      </div>

      <div class="seg-blocks">
        ${Array.from({ length: 24 }, (_, i) => `<div class="seg-block ${i < fillBlocks ? "filled" : ""}"></div>`).join("")}
      </div>
      <div class="muted" style="text-align:center;font-size:11px;">
        ${Math.max(0, lv.next_level_xp - lv.level_xp)} XP to Lvl ${displayedLevel + 1}
      </div>
    </div>

    <div style="margin-top:4px;">
      ${rows
        .map(
          (r) => `
        <div class="rating-stat-row">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="color:${r.color};font-size:15px;">${r.icon}</span>
            <span class="micro-label" style="font-size:11px;color:var(--cream);letter-spacing:1.2px;">${r.label}</span>
          </div>
          <div class="rating-stat-num">
            <span style="color:var(--emerald);font-size:10px;">▲</span>
            <span>${displayedStats[r.key] || 20}</span>
          </div>
        </div>`
        )
        .join("")}
    </div>
  `;

  container.querySelector("#rating-back").onclick = onBack;
  container.querySelectorAll("[data-rtab]").forEach((btn) => {
    btn.onclick = () => {
      ratingTab = btn.dataset.rtab;
      renderRatingView(container, state, onBack);
    };
  });
}

/* SCREEN 3: INSIGHT (matches Screenshot 3) */
export function renderInsightView(container, state, onNavigate) {
  const day = state.progress.current_day;
  const avatar = state.computed.avatar;
  const totalDone = state.computed.total_tasks_done || 0;
  const proteinToday = state.computed.protein_today || 0;
  const avgExhaustion = Math.round(
    Object.values(state.computed.muscle_map || {}).reduce((acc, m) => acc + m.exhaustion, 0) / 10
  );
  const peakTarget = 28;
  const peakProgress = Math.min(peakTarget, totalDone);

  container.innerHTML = `
    <div class="section-header">
      <h1 class="display-font" style="font-size:28px;">Insight</h1>
      <div class="card" style="padding:6px 10px;">
        <div class="micro-label" style="font-size:9px;">NEXT PEAK</div>
        <div style="font-weight:900;font-size:14px;">${peakProgress}<span class="muted"> / ${peakTarget} tasks</span></div>
        <div class="stat-bar" style="margin-top:3px;"><div class="stat-bar-fill" style="width:${Math.round((peakProgress / peakTarget) * 100)}%;background:var(--emerald);"></div></div>
      </div>
    </div>

    <!-- Class Profile Hero Card -->
    <div class="class-hero-card" style="background-image:url('/scenes/rogue_hero.jpg');">
      <div class="section-header">
        <span class="micro-label" style="color:#c7dcd0;">${escapeHtml(state.profile.name.toUpperCase())}'S ANALYSIS · DAY ${day}</span>
        <span class="status-pill" style="font-size:10px;padding:3px 7px;">18% of users</span>
      </div>
      <div class="display-font" style="font-size:32px;margin-top:8px;">${escapeHtml(avatar.title.toUpperCase().split(" ")[0])}</div>
      <div class="muted" style="color:#d7e8de;font-size:12px;">Your peak days are who you are.</div>

      <div class="stat-tile-5">
        <div class="mini-stat-box">
          <div style="font-size:16px;font-weight:900;">${state.stats.wisdom}</div>
          <div class="micro-label" style="font-size:8px;">WISDOM</div>
        </div>
        <div class="mini-stat-box highlight">
          <div style="font-size:16px;font-weight:900;">${state.stats.confidence}</div>
          <div class="micro-label" style="font-size:8px;">CONFID.</div>
        </div>
        <div class="mini-stat-box">
          <div style="font-size:16px;font-weight:900;">${state.stats.strength}</div>
          <div class="micro-label" style="font-size:8px;">STRENGTH</div>
        </div>
        <div class="mini-stat-box">
          <div style="font-size:16px;font-weight:900;">${state.stats.discipline}</div>
          <div class="micro-label" style="font-size:8px;">DISC.</div>
        </div>
        <div class="mini-stat-box">
          <div style="font-size:16px;font-weight:900;">${state.stats.focus}</div>
          <div class="micro-label" style="font-size:8px;">FOCUS</div>
        </div>
      </div>

      <button id="toggle-deep-btn" class="btn btn-ghost btn-sm btn-full">DEEP ANALYSIS ${deepAnalysisOpen ? "⌃" : "⌄"}</button>
      ${
        deepAnalysisOpen
          ? `<div style="margin-top:10px;font-size:12px;color:#d7e8de;display:flex;justify-content:space-between;">
              <span>Strengths: <strong>${(state.profile.strengths || []).join(", ") || "Discipline"}</strong></span>
              <span>Blind Spots: <strong>${(state.profile.blind_spots || []).join(", ") || "Focus"}</strong></span>
            </div>`
          : ""
      }
    </div>

    <!-- 2-Column Insights Grid -->
    <div class="two-col-grid">
      <div class="card" id="open-rating-card" style="cursor:pointer;">
        <div class="micro-label">TOTAL TASKS DONE</div>
        <div class="display-font" style="font-size:32px;margin:4px 0 0;">${totalDone}</div>
        <div class="muted" style="font-size:10px;margin-bottom:8px;">SINCE DAY 1</div>
        <svg viewBox="0 0 120 42" width="100%" height="42">
          <polygon points="0,40 20,34 45,28 70,22 95,14 120,8 120,42 0,42" fill="rgba(52,211,153,0.18)"/>
          <polyline points="0,40 20,34 45,28 70,22 95,14 120,8" fill="none" stroke="#34d399" stroke-width="2"/>
          <circle cx="116" cy="9" r="3.5" fill="#34d399"/>
        </svg>
        <div style="display:flex;justify-content:space-between;font-size:10px;margin-top:4px;">
          <span style="color:var(--emerald);">— YOU</span>
          <span class="muted">Tap for Rating →</span>
        </div>
      </div>

      <div class="card">
        <div class="section-header">
          <span class="micro-label">TASK SUGGESTION</span>
          <span class="muted" style="font-size:10px;">1/5</span>
        </div>
        <div class="display-font" style="font-size:26px;margin-top:4px;">${Math.max(120, proteinToday)}g</div>
        <div class="muted" style="font-size:10px;margin-bottom:8px;">PROTEIN / DAY</div>
        <div class="muted" style="font-size:11px;margin-bottom:10px;">
          ⚡ Muscle load ${avgExhaustion}% avg<br/>
          👟 ${state.wellness.steps.toLocaleString()} steps today
        </div>
        <div style="display:flex;gap:6px;">
          <button id="ins-go-health" class="btn btn-ghost btn-sm" style="flex:1;font-size:10px;">LOG MEAL</button>
          <button id="ins-go-wo" class="btn btn-ghost btn-sm" style="flex:1;font-size:10px;">BODY MAP</button>
        </div>
      </div>
    </div>

    <!-- Before & After Comparison -->
    <div class="section-header" style="margin-top:2px;">
      <span class="micro-label">BEFORE & AFTER</span>
      <span class="muted" style="font-size:11px;">Day 1 → Day ${day}</span>
    </div>
    <div class="three-col-grid">
      <div class="card" style="padding:10px;">
        <div class="micro-label" style="font-size:9px;">💧 DAILY WATER</div>
        <div style="font-weight:800;font-size:15px;margin-top:4px;">${(state.wellness.water_ml / 1000).toFixed(1)} L</div>
        <div class="muted" style="font-size:10px;">Day 1: 0.7 L</div>
      </div>
      <div class="card" style="padding:10px;">
        <div class="micro-label" style="font-size:9px;">☀️ WAKE TIME</div>
        <div style="font-weight:800;font-size:15px;margin-top:4px;">06:30 AM</div>
        <div class="muted" style="font-size:10px;">Day 1: 10:48 AM</div>
      </div>
      <div class="card" style="padding:10px;">
        <div class="micro-label" style="font-size:9px;">📱 SCREEN CAP</div>
        <div style="font-weight:800;font-size:15px;margin-top:4px;">2h 15m</div>
        <div class="muted" style="font-size:10px;">Day 1: 4h 22m</div>
      </div>
    </div>

    <!-- Guide / Book Summaries Banner -->
    <div class="quest-banner-card" id="open-books-banner" style="min-height:82px;background-image:url('/scenes/read.jpg');">
      <div class="section-header">
        <div>
          <span class="quest-streak-badge" style="font-size:9px;">4,128 ENROLLED • BOOK SUMMARIES</span>
          <div style="font-weight:800;font-size:16px;margin-top:6px;">How To Fix Your Entire Life</div>
          <div class="muted" style="color:#c7dcd0;font-size:11px;">Curated habit science & summaries (+35 XP)</div>
        </div>
        <button class="sq-icon-btn" style="background:rgba(255,255,255,0.16);color:#fff;">&gt;</button>
      </div>
    </div>
  `;

  container.querySelector("#toggle-deep-btn").onclick = () => {
    deepAnalysisOpen = !deepAnalysisOpen;
    renderInsightView(container, state, onNavigate);
  };
  container.querySelector("#open-rating-card").onclick = () => onNavigate("rating");
  container.querySelector("#ins-go-health").onclick = () => onNavigate("tools", "wellness");
  container.querySelector("#ins-go-wo").onclick = () => onNavigate("workouts");
  container.querySelector("#open-books-banner").onclick = () => onNavigate("tools", "books");
}

/* SCREEN 5: ACHIEVEMENTS (matches Screenshot 5) */
export function renderAchievementsView(container, state, onBack) {
  const unlocked = new Set(state.unlocked_achievements || []);
  const catalog = state.computed.achievements_catalog || [];

  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;">
      <button id="ach-back" class="sq-icon-btn">←</button>
    </div>
    <h1 class="display-font" style="font-size:30px;">Achievements</h1>
    <div class="muted" style="margin-top:-6px;">You have unlocked ${unlocked.size}/${catalog.length} achievements</div>

    <div class="ach-tile-grid">
      ${catalog
        .map((a) => {
          const isOpen = unlocked.has(a.id);
          return `
          <div class="ach-tile ${isOpen ? "unlocked" : ""}" data-ach="${a.id}" title="${escapeHtml(a.title)}">
            ${isOpen ? `<img src="${escapeHtml(a.scene || "/scenes/run.jpg")}" alt="${escapeHtml(a.title)}" />` : "?"}
          </div>`;
        })
        .join("")}
      ${Array.from({ length: Math.max(0, 16 - catalog.length) }, () => `<div class="ach-tile">?</div>`).join("")}
    </div>
  `;

  container.querySelector("#ach-back").onclick = onBack;
  container.querySelectorAll("[data-ach]").forEach((tile) => {
    tile.onclick = () => {
      const a = catalog.find((x) => x.id === tile.dataset.ach);
      if (!a) return;
      const isOpen = unlocked.has(a.id);
      openModal(`
        <div class="section-header" style="margin-bottom:10px;">
          <span class="display-font" style="font-size:18px;">${escapeHtml(a.title)}</span>
          <button id="ach-close" class="sq-icon-btn">✕</button>
        </div>
        ${isOpen ? `<img src="${escapeHtml(a.scene)}" style="width:100%;height:140px;object-fit:cover;border-radius:8px;margin-bottom:10px;" />` : ""}
        <p class="muted" style="margin-bottom:10px;">${escapeHtml(a.desc)}</p>
        <div class="status-pill ${isOpen ? "status-pill-orange" : ""}">${isOpen ? "✓ UNLOCKED" : "🔒 LOCKED"}</div>
      `);
      document.getElementById("ach-close").onclick = closeModal;
    };
  });
}
