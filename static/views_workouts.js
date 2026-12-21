import { apiPost, closeModal, escapeHtml, openModal, showLevelUpCelebration, showToast, spawnXpBurst } from "./api.js";
import { startExerciseGuideAnimation } from "./exercise_guides.js";

const MUSCLE_LABELS = {
  chest: "Chest (Pecs)",
  shoulders: "Shoulders (Delts)",
  back: "Back / Lats",
  biceps: "Biceps",
  triceps: "Triceps",
  core: "Core / Abs",
  quads: "Quads",
  hamstrings: "Hamstrings",
  glutes: "Glutes",
  calves: "Calves",
};

const WORKOUT_SCENES = {
  w_kb_rop: "/scenes/pull_workout.jpg",
  w_kb_upper_armor: "/scenes/pull_workout.jpg",
  w_kb_gorilla: "/scenes/pushups.jpg",
  w_kb_snatch_test: "/scenes/rogue_hero.jpg",
  w_kb_lower_power: "/scenes/run.jpg",
  w_kb_10k_swing: "/scenes/rogue_hero.jpg",
  w_kb_hinge_builder: "/scenes/run.jpg",
  w_kb_ss: "/scenes/rogue_hero.jpg",
  w_kb_abc: "/scenes/pull_workout.jpg",
  w_kb_dfw: "/scenes/pushups.jpg",
  w_kb_iron_cardio: "/scenes/meditate.jpg",
  w_opm: "/scenes/run.jpg",
  w_saiyan: "/scenes/pull_workout.jpg",
  w_eight_gates: "/scenes/pushups.jpg",
  w_solo_shadow: "/scenes/rogue_hero.jpg",
  w_push: "/scenes/pushups.jpg",
  w_pull: "/scenes/pull_workout.jpg",
  w_legs: "/scenes/run.jpg",
  w_cali_upper: "/scenes/pushups.jpg",
  w_core: "/scenes/meditate.jpg",
};

let woCategoryFilter = "Kettlebell"; // Strictly isolates Kettlebell recommendations when selected
let kbSplitFilter = "All"; // 'All' | 'Upper Body' | 'Lower Body' | 'Full Body'
let selectedHeroId = null;
let selectedVariantByWorkout = {};
let activeWorkout = null;
let workoutTimerSec = 0;
let workoutTimerId = null;
let restSec = 0;
let restTimerId = null;
let selectedMuscleFilter = null;

function recoveryColor(recovery) {
  if (recovery >= 80) return "#34d399";
  if (recovery >= 50) return "#ff9500";
  return "#ef4444";
}

function gradIdFor(recovery) {
  if (recovery >= 80) return "url(#m3d-green)";
  if (recovery >= 50) return "url(#m3d-amber)";
  return "url(#m3d-red)";
}

function renderBodyMapSvg(muscleMap, highlightMuscles = []) {
  const fillFor = (m) => gradIdFor(muscleMap[m]?.recovery ?? 100);
  const strokeFor = (m) => (highlightMuscles.includes(m) ? "#eef5f0" : "#07140d");
  const swFor = (m) => (highlightMuscles.includes(m) ? "2" : "1.1");
  const filterFor = (m) => (highlightMuscles.includes(m) ? "url(#holoGlow)" : "");

  const defs = `
    <defs>
      <radialGradient id="m3d-green" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#6ee7b7"/>
        <stop offset="55%" stop-color="#1f9d60"/>
        <stop offset="100%" stop-color="#0b3b24"/>
      </radialGradient>
      <radialGradient id="m3d-amber" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#fde68a"/>
        <stop offset="55%" stop-color="#d97706"/>
        <stop offset="100%" stop-color="#5a2b07"/>
      </radialGradient>
      <radialGradient id="m3d-red" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#fca5a5"/>
        <stop offset="55%" stop-color="#dc2626"/>
        <stop offset="100%" stop-color="#520c0c"/>
      </radialGradient>
      <linearGradient id="shellGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#284735"/>
        <stop offset="100%" stop-color="#0d1a13"/>
      </linearGradient>
      <filter id="holoGlow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="2.2" result="blur"/>
        <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
  `;

  return `
    <div class="bodymap-grid">
      <!-- 3D HOLOGRAPHIC ANTERIOR (FRONT) -->
      <div class="bodymap-svg-box">
        <div class="holo-scanline"></div>
        <div class="micro-label" style="color:#6ee7b7;margin-bottom:2px;">ANTERIOR • 3D SCAN</div>
        <svg viewBox="0 0 140 250" width="100%" height="214">
          ${defs}
          <!-- Perspective Hologram Base Ring -->
          <ellipse cx="70" cy="232" rx="46" ry="8" fill="none" stroke="rgba(52,211,153,0.45)" stroke-width="1"/>
          <ellipse cx="70" cy="232" rx="30" ry="4.5" fill="rgba(46,168,102,0.16)" stroke="rgba(110,231,183,0.35)" stroke-width="0.8"/>

          <!-- Head + Cyber Visor + Neck -->
          <ellipse cx="70" cy="22" rx="12" ry="14" fill="url(#shellGrad)" stroke="#2ea866" stroke-width="1"/>
          <rect x="61" y="19" width="18" height="4" rx="2" fill="#34d399" opacity="0.85"/>
          <path d="M63 35 L77 35 L82 44 L58 44 Z" fill="url(#shellGrad)"/>

          <!-- Deltoids (3D rounded caps) -->
          <path class="muscle-part" data-muscle="shoulders" filter="${filterFor("shoulders")}" d="M48 44 Q28 45 27 65 Q36 69 47 62 Z" fill="${fillFor("shoulders")}" stroke="${strokeFor("shoulders")}" stroke-width="${swFor("shoulders")}"/>
          <path class="muscle-part" data-muscle="shoulders" filter="${filterFor("shoulders")}" d="M92 44 Q112 45 113 65 Q104 69 93 62 Z" fill="${fillFor("shoulders")}" stroke="${strokeFor("shoulders")}" stroke-width="${swFor("shoulders")}"/>

          <!-- Sculpted Left & Right Pectorals -->
          <path class="muscle-part" data-muscle="chest" filter="${filterFor("chest")}" d="M48 46 Q59 44 69 48 L69 72 Q58 76 47 70 Z" fill="${fillFor("chest")}" stroke="${strokeFor("chest")}" stroke-width="${swFor("chest")}"/>
          <path class="muscle-part" data-muscle="chest" filter="${filterFor("chest")}" d="M92 46 Q81 44 71 48 L71 72 Q82 76 93 70 Z" fill="${fillFor("chest")}" stroke="${strokeFor("chest")}" stroke-width="${swFor("chest")}"/>

          <!-- Biceps -->
          <ellipse class="muscle-part" data-muscle="biceps" filter="${filterFor("biceps")}" cx="31" cy="80" rx="6.5" ry="15" fill="${fillFor("biceps")}" stroke="${strokeFor("biceps")}" stroke-width="${swFor("biceps")}"/>
          <ellipse class="muscle-part" data-muscle="biceps" filter="${filterFor("biceps")}" cx="109" cy="80" rx="6.5" ry="15" fill="${fillFor("biceps")}" stroke="${strokeFor("biceps")}" stroke-width="${swFor("biceps")}"/>

          <!-- Forearms -->
          <path d="M25 96 L35 96 L32 128 L24 128 Z" fill="url(#shellGrad)" stroke="#223629"/>
          <path d="M105 96 L115 96 L116 128 L108 128 Z" fill="url(#shellGrad)" stroke="#223629"/>

          <!-- Sculpted Six-Pack Abs + Core -->
          <rect class="muscle-part" data-muscle="core" filter="${filterFor("core")}" x="56" y="75" width="13" height="12" rx="3" fill="${fillFor("core")}" stroke="${strokeFor("core")}" stroke-width="${swFor("core")}"/>
          <rect class="muscle-part" data-muscle="core" filter="${filterFor("core")}" x="71" y="75" width="13" height="12" rx="3" fill="${fillFor("core")}" stroke="${strokeFor("core")}" stroke-width="${swFor("core")}"/>
          <rect class="muscle-part" data-muscle="core" filter="${filterFor("core")}" x="56" y="89" width="13" height="12" rx="3" fill="${fillFor("core")}" stroke="${strokeFor("core")}" stroke-width="${swFor("core")}"/>
          <rect class="muscle-part" data-muscle="core" filter="${filterFor("core")}" x="71" y="89" width="13" height="12" rx="3" fill="${fillFor("core")}" stroke="${strokeFor("core")}" stroke-width="${swFor("core")}"/>
          <rect class="muscle-part" data-muscle="core" filter="${filterFor("core")}" x="58" y="103" width="24" height="14" rx="5" fill="${fillFor("core")}" stroke="${strokeFor("core")}" stroke-width="${swFor("core")}"/>

          <!-- Sculpted Quads -->
          <path class="muscle-part" data-muscle="quads" filter="${filterFor("quads")}" d="M48 122 L68 124 L65 174 Q54 180 46 168 Z" fill="${fillFor("quads")}" stroke="${strokeFor("quads")}" stroke-width="${swFor("quads")}"/>
          <path class="muscle-part" data-muscle="quads" filter="${filterFor("quads")}" d="M92 122 L72 124 L75 174 Q86 180 94 168 Z" fill="${fillFor("quads")}" stroke="${strokeFor("quads")}" stroke-width="${swFor("quads")}"/>

          <!-- Lower Legs / Calves -->
          <ellipse class="muscle-part" data-muscle="calves" filter="${filterFor("calves")}" cx="55" cy="199" rx="7.5" ry="22" fill="${fillFor("calves")}" stroke="${strokeFor("calves")}" stroke-width="${swFor("calves")}"/>
          <ellipse class="muscle-part" data-muscle="calves" filter="${filterFor("calves")}" cx="85" cy="199" rx="7.5" ry="22" fill="${fillFor("calves")}" stroke="${strokeFor("calves")}" stroke-width="${swFor("calves")}"/>
        </svg>
      </div>

      <!-- 3D HOLOGRAPHIC POSTERIOR (BACK) -->
      <div class="bodymap-svg-box">
        <div class="holo-scanline" style="animation-delay:1.8s;"></div>
        <div class="micro-label" style="color:#6ee7b7;margin-bottom:2px;">POSTERIOR • 3D SCAN</div>
        <svg viewBox="0 0 140 250" width="100%" height="214">
          ${defs}
          <ellipse cx="70" cy="232" rx="46" ry="8" fill="none" stroke="rgba(52,211,153,0.45)" stroke-width="1"/>
          <ellipse cx="70" cy="232" rx="30" ry="4.5" fill="rgba(46,168,102,0.16)" stroke="rgba(110,231,183,0.35)" stroke-width="0.8"/>

          <ellipse cx="70" cy="22" rx="12" ry="14" fill="url(#shellGrad)" stroke="#2ea866" stroke-width="1"/>
          <path d="M58 44 L70 34 L82 44 Z" fill="${fillFor("back")}" stroke="${strokeFor("back")}" stroke-width="1"/>

          <!-- Rear Delts -->
          <path class="muscle-part" data-muscle="shoulders" filter="${filterFor("shoulders")}" d="M48 44 Q28 45 27 65 Q36 69 47 62 Z" fill="${fillFor("shoulders")}" stroke="${strokeFor("shoulders")}" stroke-width="${swFor("shoulders")}"/>
          <path class="muscle-part" data-muscle="shoulders" filter="${filterFor("shoulders")}" d="M92 44 Q112 45 113 65 Q104 69 93 62 Z" fill="${fillFor("shoulders")}" stroke="${strokeFor("shoulders")}" stroke-width="${swFor("shoulders")}"/>

          <!-- V-Taper Lats & Mid-Back -->
          <path class="muscle-part" data-muscle="back" filter="${filterFor("back")}" d="M47 46 L69 48 L69 96 L56 96 Z" fill="${fillFor("back")}" stroke="${strokeFor("back")}" stroke-width="${swFor("back")}"/>
          <path class="muscle-part" data-muscle="back" filter="${filterFor("back")}" d="M93 46 L71 48 L71 96 L84 96 Z" fill="${fillFor("back")}" stroke="${strokeFor("back")}" stroke-width="${swFor("back")}"/>
          <line x1="70" y1="42" x2="70" y2="100" stroke="#6ee7b7" stroke-width="1" stroke-dasharray="2 3" opacity="0.6"/>

          <!-- Triceps Horseshoe -->
          <ellipse class="muscle-part" data-muscle="triceps" filter="${filterFor("triceps")}" cx="31" cy="80" rx="6.5" ry="15" fill="${fillFor("triceps")}" stroke="${strokeFor("triceps")}" stroke-width="${swFor("triceps")}"/>
          <ellipse class="muscle-part" data-muscle="triceps" filter="${filterFor("triceps")}" cx="109" cy="80" rx="6.5" ry="15" fill="${fillFor("triceps")}" stroke="${strokeFor("triceps")}" stroke-width="${swFor("triceps")}"/>

          <path d="M25 96 L35 96 L32 128 L24 128 Z" fill="url(#shellGrad)" stroke="#223629"/>
          <path d="M105 96 L115 96 L116 128 L108 128 Z" fill="url(#shellGrad)" stroke="#223629"/>

          <!-- Sculpted Glutes -->
          <ellipse class="muscle-part" data-muscle="glutes" filter="${filterFor("glutes")}" cx="58" cy="113" rx="12" ry="14" fill="${fillFor("glutes")}" stroke="${strokeFor("glutes")}" stroke-width="${swFor("glutes")}"/>
          <ellipse class="muscle-part" data-muscle="glutes" filter="${filterFor("glutes")}" cx="82" cy="113" rx="12" ry="14" fill="${fillFor("glutes")}" stroke="${strokeFor("glutes")}" stroke-width="${swFor("glutes")}"/>

          <!-- Hamstrings -->
          <path class="muscle-part" data-muscle="hamstrings" filter="${filterFor("hamstrings")}" d="M47 128 L68 128 L65 174 Q54 179 47 168 Z" fill="${fillFor("hamstrings")}" stroke="${strokeFor("hamstrings")}" stroke-width="${swFor("hamstrings")}"/>
          <path class="muscle-part" data-muscle="hamstrings" filter="${filterFor("hamstrings")}" d="M93 128 L72 128 L75 174 Q86 179 93 168 Z" fill="${fillFor("hamstrings")}" stroke="${strokeFor("hamstrings")}" stroke-width="${swFor("hamstrings")}"/>

          <!-- Calves (Gastrocnemius diamond) -->
          <ellipse class="muscle-part" data-muscle="calves" filter="${filterFor("calves")}" cx="55" cy="199" rx="7.5" ry="22" fill="${fillFor("calves")}" stroke="${strokeFor("calves")}" stroke-width="${swFor("calves")}"/>
          <ellipse class="muscle-part" data-muscle="calves" filter="${filterFor("calves")}" cx="85" cy="199" rx="7.5" ry="22" fill="${fillFor("calves")}" stroke="${strokeFor("calves")}" stroke-width="${swFor("calves")}"/>
        </svg>
      </div>
    </div>
    <div style="display:flex;justify-content:center;gap:12px;font-size:10px;color:var(--text-muted);margin-top:8px;">
      <span>● <span style="color:#34d399;">Recovered (80–100%)</span></span>
      <span>● <span style="color:#ff9500;">Moderate (50–79%)</span></span>
      <span>● <span style="color:#ef4444;">Exhausted (&lt;50%)</span></span>
    </div>
  `;
}

function startWorkoutSession(rec) {
  const chosenVariant = selectedVariantByWorkout[rec.id] || rec.variants?.[0] || "Standard";
  const mult = /heavy|beast|sinister|100x|s-rank|weighted|500|30 rounds/i.test(chosenVariant) ? 1.2 : 1.0;

  activeWorkout = {
    template_id: rec.id,
    name: `${rec.name} (${chosenVariant})`,
    primary_muscles: rec.primary_muscles,
    exercises: rec.exercises.map((ex) => ({
      id: ex.id,
      name: ex.name,
      muscles: ex.muscles,
      last_weight: ex.last_weight,
      last_reps: ex.last_reps,
      last_day: ex.last_day,
      sets: Array.from({ length: ex.default_sets }, () => ({
        weight: Math.round(ex.last_weight * mult),
        reps: ex.last_reps,
        completed: false,
      })),
    })),
  };
  workoutTimerSec = 0;
  if (workoutTimerId) clearInterval(workoutTimerId);
  workoutTimerId = setInterval(() => {
    workoutTimerSec++;
    const el = document.getElementById("live-wo-clock");
    if (el) {
      const m = Math.floor(workoutTimerSec / 60);
      const s = workoutTimerSec % 60;
      el.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
  }, 1000);
}

function triggerRestTimer(seconds = 60) {
  restSec = seconds;
  if (restTimerId) clearInterval(restTimerId);
  const el = document.getElementById("rest-pill");
  if (el) el.textContent = `Rest: ${restSec}s`;
  restTimerId = setInterval(() => {
    restSec = Math.max(0, restSec - 1);
    const pill = document.getElementById("rest-pill");
    if (pill) pill.textContent = restSec > 0 ? `Rest: ${restSec}s` : "Ready for next set!";
    if (restSec === 0) clearInterval(restTimerId);
  }, 1000);
}

export function renderWorkoutsView(container, state, onStateUpdate) {
  const muscleMap = state.computed.muscle_map || {};
  const recs = state.computed.workout_recommendations || [];
  const sessions = state.wellness.workout_sessions || [];
  const lastSessionMuscles = sessions[0]?.muscles || [];
  const highlight = activeWorkout
    ? activeWorkout.primary_muscles
    : selectedMuscleFilter
    ? [selectedMuscleFilter]
    : lastSessionMuscles;

  if (activeWorkout) {
    const completedSets = activeWorkout.exercises.reduce(
      (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
      0
    );
    const totalSets = activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
    const liveScene = WORKOUT_SCENES[activeWorkout.template_id] || "/scenes/pull_workout.jpg";

    container.innerHTML = `
      <div class="card" style="padding:10px;">
        <div class="wo-hero-banner" style="height:126px;background-image:url('${escapeHtml(liveScene)}');margin-bottom:10px;">
          <div class="section-header">
            <span class="wo-pill-white">● LIVE <span id="live-wo-clock">00:00</span></span>
            <span class="wo-pill-white">${completedSets} / ${totalSets} SETS</span>
          </div>
          <div>
            <div class="display-font" style="font-size:20px;">${escapeHtml(activeWorkout.name)}</div>
            <div style="font-size:11px;color:#c7dcd0;">${activeWorkout.primary_muscles.map((m) => MUSCLE_LABELS[m] || m).join(" • ")}</div>
          </div>
        </div>

        <div class="section-header" style="margin-bottom:10px;">
          <span id="rest-pill" class="status-pill status-pill-orange">${restSec > 0 ? `Rest: ${restSec}s` : "Tap ✓ to log set & start 60s rest"}</span>
          <button id="cancel-live-wo" class="btn btn-ghost btn-sm">Cancel</button>
        </div>

        ${activeWorkout.exercises
          .map(
            (ex, ei) => `
          <div class="exercise-box">
            <div class="section-header" style="gap:6px;">
              <div>
                <div style="font-weight:800;font-size:13px;">${escapeHtml(ex.name)}</div>
                <span class="muted" style="font-size:11px;">${ex.last_day ? `Prev (Day ${ex.last_day}): ${ex.last_weight}kg × ${ex.last_reps}` : `Target: ${ex.last_weight}kg × ${ex.last_reps}`}</span>
              </div>
              <button class="btn btn-ghost btn-sm" style="padding:4px 8px;font-size:10px;white-space:nowrap;" data-guide="${escapeHtml(ex.name)}">📖 Form</button>
            </div>
            <div style="display:grid;grid-template-columns:32px 1fr 1fr 34px;gap:6px;font-size:10px;color:var(--text-muted);margin-top:6px;text-align:center;">
              <span>SET</span><span>KG</span><span>REPS</span><span>DONE</span>
            </div>
            ${ex.sets
              .map(
                (s, si) => `
              <div class="set-row">
                <span style="font-size:12px;font-weight:800;text-align:center;color:var(--text-muted);">${si + 1}</span>
                <input class="set-input" type="number" step="0.5" value="${s.weight}" data-ex="${ei}" data-set="${si}" data-field="weight" />
                <input class="set-input" type="number" value="${s.reps}" data-ex="${ei}" data-set="${si}" data-field="reps" />
                <button class="set-done-btn ${s.completed ? "checked" : ""}" data-toggle-set="${ei}-${si}">✓</button>
              </div>`
              )
              .join("")}
            <button class="btn btn-ghost btn-sm" style="margin-top:8px;width:100%;" data-add-set="${ei}">+ Add Set</button>
          </div>`
          )
          .join("")}

        <button id="finish-live-wo" class="btn btn-orange btn-full">FINISH & SAVE WORKOUT (+XP)</button>
      </div>
    `;

    container.querySelectorAll("[data-guide]").forEach((btn) => {
      btn.onclick = () => startExerciseGuideAnimation(btn.dataset.guide, openModal, closeModal, escapeHtml);
    });

    container.querySelectorAll(".set-input").forEach((inp) => {
      inp.oninput = () => {
        const ei = Number(inp.dataset.ex);
        const si = Number(inp.dataset.set);
        activeWorkout.exercises[ei].sets[si][inp.dataset.field] = Number(inp.value || 0);
      };
    });

    container.querySelectorAll("[data-toggle-set]").forEach((btn) => {
      btn.onclick = (e) => {
        const [ei, si] = btn.dataset.toggleSet.split("-").map(Number);
        const cur = activeWorkout.exercises[ei].sets[si].completed;
        activeWorkout.exercises[ei].sets[si].completed = !cur;
        if (!cur) {
          spawnXpBurst("SET ✓", e.clientX, e.clientY);
          triggerRestTimer(60);
        }
        renderWorkoutsView(container, state, onStateUpdate);
      };
    });

    container.querySelectorAll("[data-add-set]").forEach((btn) => {
      btn.onclick = () => {
        const ei = Number(btn.dataset.addSet);
        const prev = activeWorkout.exercises[ei].sets.slice(-1)[0] || { weight: 20, reps: 10 };
        activeWorkout.exercises[ei].sets.push({ weight: prev.weight, reps: prev.reps, completed: false });
        renderWorkoutsView(container, state, onStateUpdate);
      };
    });

    container.querySelector("#cancel-live-wo").onclick = () => {
      clearInterval(workoutTimerId);
      clearInterval(restTimerId);
      activeWorkout = null;
      renderWorkoutsView(container, state, onStateUpdate);
    };

    container.querySelector("#finish-live-wo").onclick = async () => {
      clearInterval(workoutTimerId);
      clearInterval(restTimerId);
      const mins = Math.max(15, Math.round(workoutTimerSec / 60) || 35);
      const payload = {
        template_id: activeWorkout.template_id,
        name: activeWorkout.name,
        duration_minutes: mins,
        primary_muscles: activeWorkout.primary_muscles,
        exercises: activeWorkout.exercises.map((ex) => ({
          id: ex.id,
          name: ex.name,
          muscles: ex.muscles,
          sets: ex.sets.some((s) => s.completed)
            ? ex.sets.filter((s) => s.completed)
            : ex.sets.map((s) => ({ ...s, completed: true })),
        })),
      };
      try {
        const res = await apiPost("/api/workouts/complete", payload);
        activeWorkout = null;
        spawnXpBurst(`+${res.meta?.xp_gain || 45} XP`);
        showToast(`Workout Saved! +${res.meta?.xp_gain || 45} Strength XP • Body Map Updated`);
        if (res.meta?.leveled_up) showLevelUpCelebration(res.meta.new_level, res.state.computed.avatar);
        onStateUpdate(res.state);
      } catch (err) {
        showToast(`Could not save workout: ${err.message}`, "penalty");
      }
    };
    return;
  }

  // STRICT CATEGORY ISOLATION: Kettlebell mode shows ONLY Kettlebell workouts!
  const categoryRecs =
    woCategoryFilter === "All"
      ? recs
      : recs.filter((r) => (r.category || "Gym") === woCategoryFilter);

  const filteredRecs =
    woCategoryFilter === "Kettlebell" && kbSplitFilter !== "All"
      ? categoryRecs.filter((r) => r.body_split === kbSplitFilter)
      : categoryRecs;

  const topRec =
    (selectedHeroId && filteredRecs.find((r) => r.id === selectedHeroId)) ||
    filteredRecs[0] ||
    categoryRecs[0] ||
    recs[0];
  const totalSets = topRec.exercises.reduce((acc, ex) => acc + ex.default_sets, 0);
  const sceneUrl = WORKOUT_SCENES[topRec.id] || "/scenes/pull_workout.jpg";
  const topVariants = topRec.variants || ["Standard"];
  const activeVariant = selectedVariantByWorkout[topRec.id] || topVariants[0];

  const focusedMuscle = selectedMuscleFilter || Object.keys(muscleMap)[0];
  const focusedInfo = muscleMap[focusedMuscle] || { exhaustion: 0, recovery: 100, total_sets: 0, last_trained_day: null };

  container.innerHTML = `
    <h1 class="display-font" style="font-size:26px;">Workout Tracker</h1>

    <!-- Strict Category Tabs -->
    <div class="filter-tabs" style="flex-wrap:wrap;">
      ${["Kettlebell", "Anime", "Gym", "Calisthenics", "All"]
        .map(
          (cat) => `<button class="filter-tab ${woCategoryFilter === cat ? "active" : ""}" data-wo-cat="${cat}">${cat}</button>`
        )
        .join("")}
    </div>

    ${
      woCategoryFilter === "Kettlebell"
        ? `<div class="filter-tabs" style="flex-wrap:wrap;margin-top:-4px;">
            ${["All", "Upper Body", "Lower Body", "Full Body"]
              .map(
                (sp) => `<button class="btn btn-sm ${kbSplitFilter === sp ? "btn-orange" : "btn-ghost"}" style="padding:4px 10px;font-size:11px;" data-kb-split="${sp}">${sp === "All" ? "All KB" : sp}</button>`
              )
              .join("")}
          </div>`
        : ""
    }

    <div class="micro-label" style="color:var(--orange-bright);margin-top:-2px;">
      ${woCategoryFilter === "Kettlebell" ? `KETTLEBELL ONLY • ${kbSplitFilter.toUpperCase()}` : `${woCategoryFilter.toUpperCase()} SESSION`} • ${topRec.readiness}% READY
    </div>

    <!-- Hero Session Card -->
    <div class="card" style="padding:10px;">
      <div class="wo-hero-banner" style="background-image:url('${escapeHtml(sceneUrl)}');">
        <div class="section-header">
          <span class="wo-pill-white">● ${escapeHtml(topRec.duration.toUpperCase())}</span>
          <span class="wo-pill-white">${escapeHtml(topRec.body_split || "Full Body").toUpperCase()} · ${totalSets} SETS</span>
        </div>
        <div>
          <div class="display-font" style="font-size:22px;">${escapeHtml(topRec.name)}</div>
          ${topRec.coach ? `<div style="font-size:11px;color:#c7dcd0;">Coach / Lineage: ${escapeHtml(topRec.coach)}</div>` : ""}
        </div>
      </div>

      <!-- Variant Picker -->
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:9px;">
        ${topVariants
          .map(
            (v) => `<button class="app-chip ${activeVariant === v ? "active" : ""}" style="${activeVariant === v ? "border-color:#2ea866;color:#6ee7b7;background:rgba(31,122,76,0.22);" : ""}" data-var-wo="${topRec.id}" data-var-name="${escapeHtml(v)}">${escapeHtml(v)}</button>`
          )
          .join("")}
      </div>

      <button id="start-hero-wo" class="btn btn-orange btn-full" style="margin-top:10px;">▶ START: ${escapeHtml(activeVariant.toUpperCase())}</button>

      <div class="wo-move-pills">
        ${topRec.exercises
          .map(
            (ex, i) => `<button class="wo-move-pill" style="cursor:pointer;border:1px solid var(--border);" data-guide="${escapeHtml(ex.name)}">${i + 1}. ${escapeHtml(ex.name.split("/")[0].trim())} · ${ex.default_sets}×${ex.last_reps} 📖</button>`
          )
          .join("")}
      </div>
    </div>

    <!-- Filtered Recommendations List (strictly category-isolated) -->
    <div class="card">
      <div class="micro-label" style="margin-bottom:8px;">
        ${woCategoryFilter.toUpperCase()} PROGRAMS & VARIANTS (${filteredRecs.length})
      </div>
      ${filteredRecs
        .map(
          (r) => `
        <div style="padding:10px 0;border-bottom:1px solid var(--border);cursor:pointer;" data-preview-wo="${r.id}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div style="flex:1;min-width:0;">
              <div style="font-weight:800;font-size:13px;${r.id === topRec.id ? "color:#6ee7b7;" : ""}">${r.id === topRec.id ? "● " : ""}${escapeHtml(r.name)} <span class="status-pill" style="font-size:9px;padding:1px 6px;">${escapeHtml(r.body_split || "Full Body")}</span></div>
              <div class="muted" style="font-size:11px;">${r.coach ? `${escapeHtml(r.coach)} • ` : ""}${escapeHtml(r.focus)} • ${r.readiness}% ready</div>
            </div>
            <button class="btn btn-orange btn-sm" data-quick-wo="${r.id}">Start</button>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
            ${(r.variants || [])
              .map((v) => {
                const isSel = (selectedVariantByWorkout[r.id] || r.variants[0]) === v;
                return `<button class="status-pill" style="font-size:9.5px;padding:2px 7px;${isSel ? "border-color:#2ea866;color:#6ee7b7;" : ""}" data-var-wo="${r.id}" data-var-name="${escapeHtml(v)}">${escapeHtml(v)}</button>`;
              })
              .join("")}
          </div>
        </div>`
        )
        .join("")}
    </div>

    <!-- FUTURISTIC 3D HOLOGRAPHIC MUSCLE BODY MAP -->
    <div class="card">
      <div class="section-header">
        <div>
          <div class="micro-label" style="color:#6ee7b7;">🧬 3D HOLOGRAPHIC MUSCLE SCAN</div>
          <div class="muted" style="font-size:11px;">Tap any sculpted muscle to inspect exhaustion vs. recovery</div>
        </div>
      </div>

      ${renderBodyMapSvg(muscleMap, highlight)}

      <div style="margin-top:10px;background:var(--surface-2);border:1px solid #284c36;border-radius:8px;padding:10px;">
        <div class="section-header" style="margin-bottom:5px;">
          <span style="font-size:13px;font-weight:800;">${MUSCLE_LABELS[focusedMuscle] || focusedMuscle}</span>
          <span style="font-size:12px;font-weight:800;color:${recoveryColor(focusedInfo.recovery)};">${focusedInfo.recovery}% Recovered · ${focusedInfo.exhaustion}% Exhausted</span>
        </div>
        <div class="stat-bar" style="margin-bottom:5px;">
          <div class="stat-bar-fill" style="width:${focusedInfo.recovery}%;background:${recoveryColor(focusedInfo.recovery)};"></div>
        </div>
        <div class="muted" style="font-size:11px;">
          Sets Logged: <strong>${focusedInfo.total_sets}</strong> • Last Trained: <strong>${focusedInfo.last_trained_day ? `Day ${focusedInfo.last_trained_day}` : "Fresh"}</strong>
        </div>
      </div>

      <div class="muscle-pill-grid">
        ${Object.entries(muscleMap)
          .map(
            ([m, info]) => `
          <div class="muscle-stat-card" data-select-muscle="${m}" style="${focusedMuscle === m ? "border-color:#2ea866;background:rgba(31,122,76,0.16);" : ""}">
            <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;">
              <span>${(MUSCLE_LABELS[m] || m).split(" ")[0]}</span>
              <span style="color:${recoveryColor(info.recovery)};">${info.recovery}%</span>
            </div>
            <div class="muted" style="font-size:10px;">Exhaustion: ${info.exhaustion}%</div>
          </div>`
          )
          .join("")}
      </div>
    </div>

    <!-- RECENT WORKOUTS -->
    <div class="section-header" style="margin-top:4px;">
      <span class="micro-label">RECENT</span>
      <span class="muted" style="font-size:11px;">${sessions.length} saved</span>
    </div>
    <div class="card">
      ${
        sessions.length
          ? sessions
              .slice(0, 5)
              .map(
                (s) => `
              <div class="section-header" style="padding:8px 0;border-bottom:1px solid var(--border);">
                <div>
                  <div style="font-weight:800;font-size:13px;">${escapeHtml(s.name)}</div>
                  <div class="muted" style="font-size:11px;">Day ${s.day} · ${s.total_sets} sets · ${s.duration_minutes} min</div>
                </div>
                <span class="status-pill">${s.total_volume_kg.toLocaleString()} kg</span>
              </div>`
              )
              .join("")
          : `<div class="muted" style="font-size:12px;">No recent sessions yet. Tap START above to log your first session.</div>`
      }
    </div>
  `;

  container.querySelector("#start-hero-wo").onclick = () => {
    startWorkoutSession(topRec);
    renderWorkoutsView(container, state, onStateUpdate);
  };

  container.querySelectorAll("[data-wo-cat]").forEach((btn) => {
    btn.onclick = () => {
      woCategoryFilter = btn.dataset.woCat;
      kbSplitFilter = "All";
      selectedHeroId = null;
      renderWorkoutsView(container, state, onStateUpdate);
    };
  });

  container.querySelectorAll("[data-kb-split]").forEach((btn) => {
    btn.onclick = () => {
      kbSplitFilter = btn.dataset.kbSplit;
      selectedHeroId = null;
      renderWorkoutsView(container, state, onStateUpdate);
    };
  });

  container.querySelectorAll("[data-preview-wo]").forEach((row) => {
    row.onclick = (e) => {
      if (e.target.closest("[data-quick-wo], [data-var-wo]")) return;
      selectedHeroId = row.dataset.previewWo;
      renderWorkoutsView(container, state, onStateUpdate);
      container.scrollIntoView({ behavior: "smooth", block: "start" });
    };
  });

  container.querySelectorAll("[data-var-wo]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      selectedVariantByWorkout[btn.dataset.varWo] = btn.dataset.varName;
      selectedHeroId = btn.dataset.varWo;
      renderWorkoutsView(container, state, onStateUpdate);
    };
  });

  container.querySelectorAll("[data-guide]").forEach((btn) => {
    btn.onclick = () => startExerciseGuideAnimation(btn.dataset.guide, openModal, closeModal, escapeHtml);
  });

  container.querySelectorAll("[data-quick-wo]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const rec = recs.find((r) => r.id === btn.dataset.quickWo);
      if (!rec) {
        showToast("Please restart python3 server.py to load new workouts!", "penalty");
        return;
      }
      startWorkoutSession(rec);
      renderWorkoutsView(container, state, onStateUpdate);
    };
  });

  container.querySelectorAll("[data-muscle], [data-select-muscle]").forEach((el) => {
    el.onclick = () => {
      selectedMuscleFilter = el.dataset.muscle || el.dataset.selectMuscle;
      renderWorkoutsView(container, state, onStateUpdate);
    };
  });
}
