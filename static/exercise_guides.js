// Smooth 60fps Interpolated Biomechanical SVG Exercise Form Guides

const GUIDE_LIBRARY = {
  pushup: {
    name: "Push-Up",
    muscles: "Chest • Triceps • Front Delts • Core",
    tempo: "2s down · 1s hold · 1s drive",
    breath: "Inhale lowering down • Exhale pressing up",
    cues: [
      "Hands slightly wider than shoulders, fingers spread gripping the floor.",
      "Brace abs & glutes so your spine stays rigid from head to heel.",
      "Lower chest within 2cm of floor with elbows at ~45°, then drive through palms.",
    ],
    frames: [
      { head: [150, 62], shoulder: [130, 74], hip: [76, 90], knee: [46, 102], ankle: [18, 114], elbow: [130, 100], hand: [132, 126] },
      { head: [150, 96], shoulder: [128, 106], hip: [76, 112], knee: [46, 116], ankle: [18, 120], elbow: [110, 92], hand: [132, 126] },
    ],
    arc: "M130,74 Q122,90 128,106",
    focusNode: "shoulder",
  },
  bench: {
    name: "Bench / Floor Press",
    muscles: "Chest • Triceps • Shoulders",
    tempo: "2s lower · 1s chest pause · 1s press",
    breath: "Inhale lowering to chest • Exhale driving upward",
    cues: [
      "Retract shoulder blades firmly into the bench or floor.",
      "Lower weight with control until elbows touch floor (or bar hits mid-chest).",
      "Press straight up without flaring elbows beyond 60°.",
    ],
    bench: true,
    frames: [
      { head: [48, 96], shoulder: [68, 98], hip: [112, 100], knee: [142, 100], ankle: [148, 128], elbow: [70, 72], hand: [70, 44], bar: [70, 42] },
      { head: [48, 96], shoulder: [68, 98], hip: [112, 100], knee: [142, 100], ankle: [148, 128], elbow: [80, 108], hand: [70, 84], bar: [70, 82] },
    ],
    arc: "M70,44 L70,84",
    focusNode: "hand",
  },
  ohp: {
    name: "Overhead Press",
    muscles: "Shoulders • Triceps • Upper Chest • Core",
    tempo: "2s lower · 1s rack · 1s lockout",
    breath: "Inhale bracing at collarbone • Exhale locking overhead",
    cues: [
      "Start with wrists stacked directly above elbows in the rack position.",
      "Squeeze glutes & ribs down to protect your lower back.",
      "Drive straight overhead until biceps finish alongside your ears.",
    ],
    frames: [
      { head: [90, 38], shoulder: [90, 56], hip: [90, 92], knee: [90, 118], ankle: [90, 138], elbow: [70, 70], hand: [80, 50], kb: [80, 48] },
      { head: [90, 38], shoulder: [90, 56], hip: [90, 92], knee: [90, 118], ankle: [90, 138], elbow: [86, 30], hand: [90, 15], kb: [90, 12] },
    ],
    arc: "M80,48 Q74,30 90,15",
    focusNode: "hand",
  },
  dips: {
    name: "Tricep Dips",
    muscles: "Triceps • Lower Chest • Front Delts",
    tempo: "2s descend · 1s hold · 1s push",
    breath: "Inhale lowering • Exhale driving to lockout",
    cues: [
      "Lock out shoulders down away from ears at the top.",
      "Lean slightly forward to bias chest, upright to hit triceps.",
      "Lower until upper arms are parallel to floor, then press smoothly up.",
    ],
    frames: [
      { head: [90, 34], shoulder: [90, 52], hip: [88, 90], knee: [86, 116], ankle: [78, 128], elbow: [76, 62], hand: [72, 62] },
      { head: [90, 58], shoulder: [90, 76], hip: [88, 110], knee: [86, 126], ankle: [78, 134], elbow: [62, 56], hand: [72, 68] },
    ],
    arc: "M90,52 L90,76",
    focusNode: "elbow",
  },
  pullup: {
    name: "Pull-Up / Lat Pulldown",
    muscles: "Lats • Upper Back • Biceps • Forearms",
    tempo: "2s lower · 1s hang · 1s pull",
    breath: "Inhale at hang • Exhale pulling chest toward bar",
    cues: [
      "Depress shoulder blades first before bending your elbows.",
      "Drive elbows straight down toward your back pockets.",
      "Lower smoothly into full extension on every repetition.",
    ],
    pullbar: true,
    frames: [
      { head: [90, 58], shoulder: [90, 76], hip: [90, 108], knee: [90, 124], ankle: [90, 138], elbow: [84, 48], hand: [90, 22] },
      { head: [90, 22], shoulder: [90, 40], hip: [90, 76], knee: [90, 102], ankle: [90, 122], elbow: [70, 54], hand: [90, 22] },
    ],
    arc: "M90,76 L90,40",
    focusNode: "shoulder",
  },
  row: {
    name: "Bent-Over / Gorilla / Renegade Row",
    muscles: "Mid-Back • Lats • Rear Delts • Biceps",
    tempo: "2s lower · 1s squeeze · 1s pull",
    breath: "Inhale reaching down • Exhale pulling toward hip",
    cues: [
      "Hinge hips back ~45° maintaining a rigid, flat spine.",
      "Pull weight in an arc toward your hip pocket—not straight up to your neck.",
      "Squeeze shoulder blades hard for 1s at the peak contraction.",
    ],
    frames: [
      { head: [130, 56], shoulder: [114, 68], hip: [72, 88], knee: [82, 114], ankle: [78, 138], elbow: [116, 94], hand: [118, 118], kb: [118, 120] },
      { head: [130, 56], shoulder: [114, 68], hip: [72, 88], knee: [82, 114], ankle: [78, 138], elbow: [92, 56], hand: [90, 82], kb: [90, 84] },
    ],
    arc: "M118,118 Q106,96 90,82",
    focusNode: "elbow",
  },
  curl: {
    name: "Crush-Grip / DB Curl",
    muscles: "Biceps • Forearms • Upper Chest",
    tempo: "2s lower · 1s squeeze · 1s curl",
    breath: "Exhale curling upward • Inhale lowering slow",
    cues: [
      "Stand tall with ribs tucked and elbows locked by your sides.",
      "Squeeze handles inward for extra tension throughout the curl.",
      "Control the lowering phase without swinging hips.",
    ],
    frames: [
      { head: [90, 32], shoulder: [90, 50], hip: [90, 90], knee: [90, 116], ankle: [90, 138], elbow: [92, 76], hand: [96, 102], kb: [98, 104] },
      { head: [90, 32], shoulder: [90, 50], hip: [90, 90], knee: [90, 116], ankle: [90, 138], elbow: [92, 76], hand: [112, 54], kb: [114, 52] },
    ],
    arc: "M96,102 Q122,82 112,54",
    focusNode: "hand",
  },
  squat: {
    name: "Goblet / Front / Back Squat",
    muscles: "Quads • Glutes • Hamstrings • Core",
    tempo: "2s descend · 1s depth pause · 1s drive",
    breath: "Inhale descending • Exhale standing strong",
    cues: [
      "Brace your core hard and keep chest tall throughout the squat.",
      "Push knees gently outward tracking over your toes as hips sink.",
      "Hit parallel or deeper, then drive through mid-foot to full lockout.",
    ],
    frames: [
      { head: [90, 30], shoulder: [90, 48], hip: [90, 86], knee: [90, 112], ankle: [90, 138], elbow: [106, 62], hand: [112, 52], kb: [114, 56] },
      { head: [98, 58], shoulder: [92, 74], hip: [66, 110], knee: [108, 108], ankle: [92, 138], elbow: [110, 84], hand: [116, 74], kb: [118, 78] },
    ],
    arc: "M90,86 Q76,98 66,110",
    focusNode: "hip",
  },
  rdl: {
    name: "Romanian / Single-Leg Deadlift",
    muscles: "Hamstrings • Glutes • Lower Back",
    tempo: "3s hinge · 1s stretch · 1s snap",
    breath: "Inhale pushing hips back • Exhale snapping tall",
    cues: [
      "Maintain a soft knee bend and neutral spine—eyes follow the horizon.",
      "Push hips horizontally straight backward until deep hamstring tension.",
      "Keep kettlebell/bar gliding tight against your legs.",
    ],
    frames: [
      { head: [90, 32], shoulder: [90, 50], hip: [90, 88], knee: [90, 114], ankle: [90, 138], elbow: [96, 72], hand: [100, 96], kb: [102, 100] },
      { head: [134, 62], shoulder: [118, 72], hip: [68, 86], knee: [86, 114], ankle: [84, 138], elbow: [118, 96], hand: [114, 122], kb: [114, 124] },
    ],
    arc: "M90,50 Q108,58 118,72",
    focusNode: "hip",
  },
  lunge: {
    name: "Lunge / Bulgarian Split Squat",
    muscles: "Quads • Glutes • Stability",
    tempo: "2s lower · 1s touch · 1s drive",
    breath: "Inhale dropping back knee • Exhale driving front heel",
    cues: [
      "Take a long enough stride so both knees form clean 90° angles.",
      "Keep torso upright and core braced.",
      "Push firmly through front heel and mid-foot to rise.",
    ],
    frames: [
      { head: [90, 30], shoulder: [90, 48], hip: [90, 86], knee: [90, 112], ankle: [90, 138], elbow: [90, 72], hand: [90, 94], kb: [90, 98] },
      { head: [92, 54], shoulder: [92, 70], hip: [88, 102], knee: [122, 112], ankle: [122, 138], elbow: [92, 86], hand: [92, 108], kb: [92, 110] },
    ],
    arc: "M90,86 L88,102",
    focusNode: "knee",
  },
  calf: {
    name: "Standing Calf Raise",
    muscles: "Calves (Gastrocnemius & Soleus)",
    tempo: "2s lower · 1s squeeze top · 1s rise",
    breath: "Exhale lifting heels • Inhale lowering slow",
    cues: [
      "Rise straight up onto the balls of your big toes—avoid rolling outward.",
      "Pause 1 full second at peak contraction.",
      "Lower slowly all the way for a full stretch.",
    ],
    frames: [
      { head: [90, 38], shoulder: [90, 56], hip: [90, 92], knee: [90, 116], ankle: [90, 138], elbow: [90, 78], hand: [90, 98], kb: [90, 102] },
      { head: [90, 24], shoulder: [90, 42], hip: [90, 78], knee: [90, 106], ankle: [90, 130], elbow: [90, 64], hand: [90, 84], kb: [90, 88] },
    ],
    arc: "M90,138 L90,130",
    focusNode: "ankle",
  },
  plank: {
    name: "Core Plank Hold",
    muscles: "Abs • Deep Core • Shoulders • Glutes",
    tempo: "Steady tension isometric hold",
    breath: "Controlled rhythmic nasal breathing",
    cues: [
      "Stack elbows directly beneath shoulders.",
      "Tuck pelvis slightly and squeeze glutes & quads hard.",
      "Hold straight line—no sagging hips.",
    ],
    frames: [
      { head: [148, 86], shoulder: [128, 94], hip: [78, 98], knee: [48, 106], ankle: [22, 116], elbow: [128, 118], hand: [144, 120] },
      { head: [148, 82], shoulder: [128, 90], hip: [78, 94], knee: [48, 102], ankle: [22, 116], elbow: [128, 118], hand: [144, 120] },
    ],
    arc: "M78,94 L78,98",
    focusNode: "hip",
  },
  situp: {
    name: "Sit-Up / Hanging Leg Raise",
    muscles: "Upper & Lower Abs • Hip Flexors",
    tempo: "2s lower · 1s squeeze · 1s curl",
    breath: "Exhale curling up • Inhale lowering slow",
    cues: [
      "Keep chin neutral and curl using abdominal tension—not momentum.",
      "Pause briefly at peak contraction.",
      "Control the return down so core stays loaded.",
    ],
    frames: [
      { head: [44, 114], shoulder: [62, 118], hip: [98, 120], knee: [126, 98], ankle: [146, 124], elbow: [62, 104], hand: [52, 108] },
      { head: [108, 68], shoulder: [102, 84], hip: [98, 120], knee: [126, 98], ankle: [146, 124], elbow: [112, 90], hand: [124, 86] },
    ],
    arc: "M44,114 Q68,78 108,68",
    focusNode: "head",
  },
  kbswing: {
    name: "Kettlebell Swing",
    muscles: "Glutes • Hamstrings • Lower Back • Core",
    tempo: "Explosive hinge snap • crisp float",
    breath: "Sharp inhale hiking back • Power exhale snapping hips",
    cues: [
      "Pure HIP HINGE—never squat the swing.",
      "Hike bell tightly between thighs keeping spine flat and shoulders packed.",
      "Snap hips violently upright to float bell to chest height; arms stay relaxed!",
    ],
    frames: [
      { head: [126, 60], shoulder: [110, 72], hip: [66, 86], knee: [82, 114], ankle: [82, 138], elbow: [92, 90], hand: [76, 104], kb: [66, 112] },
      { head: [90, 30], shoulder: [90, 48], hip: [94, 88], knee: [92, 114], ankle: [90, 138], elbow: [118, 56], hand: [142, 58], kb: [152, 58] },
    ],
    arc: "M66,112 Q122,108 152,58",
    focusNode: "kb",
  },
  kbsnatch: {
    name: "Kettlebell Snatch / Clean & Press",
    muscles: "Full Body • Shoulders • Glutes • Back • Grip",
    tempo: "Ballistic pull • soft rack/lockout",
    breath: "Inhale hike • Sharp exhale punching overhead",
    cues: [
      "Start with explosive hip hinge keeping bell tight to your zipper line.",
      "Zip elbow straight up and punch hand through handle smoothly to prevent wrist slap.",
      "Pause locked out with bicep beside ear before guiding cleanly back down.",
    ],
    frames: [
      { head: [122, 62], shoulder: [108, 72], hip: [68, 88], knee: [84, 114], ankle: [84, 138], elbow: [98, 94], hand: [90, 110], kb: [88, 118] },
      { head: [90, 30], shoulder: [90, 48], hip: [90, 88], knee: [90, 114], ankle: [90, 138], elbow: [96, 28], hand: [98, 14], kb: [104, 16] },
    ],
    arc: "M88,118 Q106,68 104,16",
    focusNode: "kb",
  },
  tgu: {
    name: "Turkish Get-Up",
    muscles: "Total Stability • Shoulders • Core • Hips",
    tempo: "Slow deliberate step-by-step control",
    breath: "Steady breath behind the shield at each stage",
    cues: [
      "Keep eyes locked upward on the kettlebell until standing tall.",
      "Roll to elbow → tall hand → hip bridge → leg sweep → half-kneel → stand.",
      "Reverse each checkpoint deliberately back to the floor.",
    ],
    frames: [
      { head: [54, 112], shoulder: [70, 110], hip: [108, 116], knee: [130, 96], ankle: [148, 124], elbow: [70, 86], hand: [70, 62], kb: [70, 54] },
      { head: [90, 32], shoulder: [90, 50], hip: [90, 88], knee: [90, 114], ankle: [90, 138], elbow: [96, 28], hand: [98, 14], kb: [104, 16] },
    ],
    arc: "M70,54 Q76,28 104,16",
    focusNode: "kb",
  },
  run: {
    name: "Run / Sprint Protocol",
    muscles: "Quads • Hamstrings • Calves • Engine",
    tempo: "Consistent cadence (170–180 spm)",
    breath: "Rhythmic 2:2 or 3:3 breathing",
    cues: [
      "Tall chest with slight forward lean from the ankles.",
      "Swing bent elbows backward cleanly at 90°.",
      "Land softly beneath your center of mass.",
    ],
    frames: [
      { head: [102, 34], shoulder: [94, 52], hip: [86, 86], knee: [114, 108], ankle: [126, 134], elbow: [76, 68], hand: [92, 62] },
      { head: [102, 30], shoulder: [94, 48], hip: [86, 84], knee: [62, 112], ankle: [44, 132], elbow: [114, 62], hand: [126, 52] },
    ],
    arc: "M126,134 Q84,118 44,132",
    focusNode: "knee",
  },
};

export function resolveExerciseGuide(exerciseName) {
  const t = String(exerciseName || "").toLowerCase();
  if (/turkish|get-up|getup/.test(t)) return GUIDE_LIBRARY.tgu;
  if (/halo/.test(t)) return GUIDE_LIBRARY.ohp;
  if (/snatch|clean|thruster|high pull/.test(t)) return GUIDE_LIBRARY.kbsnatch;
  if (/swing|twist|farmer|carry/.test(t)) return GUIDE_LIBRARY.kbswing;
  if (/bench|floor press|incline|fly/.test(t)) return GUIDE_LIBRARY.bench;
  if (/overhead|ohp|seesaw|shoulder press/.test(t)) return GUIDE_LIBRARY.ohp;
  if (/dip/.test(t)) return GUIDE_LIBRARY.dips;
  if (/pull-up|pullup|pulldown|face pull/.test(t)) return GUIDE_LIBRARY.pullup;
  if (/row|gorilla|renegade/.test(t)) return GUIDE_LIBRARY.row;
  if (/curl/.test(t)) return GUIDE_LIBRARY.curl;
  if (/squat|goblet/.test(t)) return GUIDE_LIBRARY.squat;
  if (/deadlift|rdl/.test(t)) return GUIDE_LIBRARY.rdl;
  if (/lunge|split/.test(t)) return GUIDE_LIBRARY.lunge;
  if (/calf/.test(t)) return GUIDE_LIBRARY.calf;
  if (/plank/.test(t)) return GUIDE_LIBRARY.plank;
  if (/sit-up|situp|leg raise|crunch/.test(t)) return GUIDE_LIBRARY.situp;
  if (/run|sprint|km|walk/.test(t)) return GUIDE_LIBRARY.run;
  if (/push/.test(t)) return GUIDE_LIBRARY.pushup;
  return GUIDE_LIBRARY.pushup;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerpPt(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function interpolateFrame(f0, f1, t) {
  const e = easeInOutCubic(t);
  const out = {};
  for (const key of ["head", "shoulder", "hip", "knee", "ankle", "elbow", "hand"]) {
    out[key] = lerpPt(f0[key], f1[key], e);
  }
  if (f0.kb && f1.kb) out.kb = lerpPt(f0.kb, f1.kb, e);
  if (f0.bar && f1.bar) out.bar = lerpPt(f0.bar, f1.bar, e);
  return out;
}

function drawSmoothFigureSvg(f, progress, guide) {
  const phaseName = progress < 0.45 ? "CONCENTRIC / DRIVE" : progress > 0.55 ? "ECCENTRIC / RETURN" : "PEAK HOLD";
  const seg = (p1, p2, w, color) =>
    `<line x1="${p1[0].toFixed(1)}" y1="${p1[1].toFixed(1)}" x2="${p2[0].toFixed(1)}" y2="${p2[1].toFixed(1)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  const joint = (p, r = 4.2, color = "#6ee7b7") =>
    `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="#050806" stroke="${color}" stroke-width="2"/>`;

  const extras = [];
  if (guide.bench) {
    extras.push(`<rect x="34" y="106" width="96" height="8" rx="3" fill="#19271e" stroke="#2ea866" stroke-width="1.2"/>`);
    extras.push(`<rect x="46" y="114" width="8" height="24" fill="#121c16"/>`);
    extras.push(`<rect x="108" y="114" width="8" height="24" fill="#121c16"/>`);
  }
  if (guide.pullbar) {
    extras.push(`<line x1="36" y1="20" x2="144" y2="20" stroke="#4ca875" stroke-width="5" stroke-linecap="round"/>`);
  }

  let propSvg = "";
  if (f.bar) {
    propSvg = `
      <line x1="${(f.bar[0] - 26).toFixed(1)}" y1="${f.bar[1].toFixed(1)}" x2="${(f.bar[0] + 26).toFixed(1)}" y2="${f.bar[1].toFixed(1)}" stroke="#6ee7b7" stroke-width="4" stroke-linecap="round"/>
      <circle cx="${(f.bar[0] - 24).toFixed(1)}" cy="${f.bar[1].toFixed(1)}" r="8" fill="#1f7a4c" stroke="#eef5f0" stroke-width="1.5"/>
      <circle cx="${(f.bar[0] + 24).toFixed(1)}" cy="${f.bar[1].toFixed(1)}" r="8" fill="#1f7a4c" stroke="#eef5f0" stroke-width="1.5"/>`;
  }
  if (f.kb) {
    propSvg = `
      <path d="M${(f.kb[0] - 5).toFixed(1)} ${(f.kb[1] - 6).toFixed(1)} A6 6 0 0 1 ${(f.kb[0] + 5).toFixed(1)} ${(f.kb[1] - 6).toFixed(1)}" fill="none" stroke="#eef5f0" stroke-width="2.2"/>
      <circle cx="${f.kb[0].toFixed(1)}" cy="${f.kb[1].toFixed(1)}" r="9" fill="url(#kbGlow)" stroke="#6ee7b7" stroke-width="1.8"/>`;
  }

  const focusPt = f[guide.focusNode] || f.shoulder;
  const pulseR = 11 + Math.sin(progress * Math.PI) * 7;

  return `
    <svg viewBox="0 0 180 152" width="100%" height="186" style="background:radial-gradient(circle at 50% 45%,#0f1f16 0%,#050806 78%);border:1px solid #223629;border-radius:10px;">
      <defs>
        <radialGradient id="kbGlow" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#34d399"/>
          <stop offset="100%" stop-color="#0f3f26"/>
        </radialGradient>
        <linearGradient id="torsoGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#eef5f0"/>
          <stop offset="100%" stop-color="#4ca875"/>
        </linearGradient>
        <filter id="neonGreen" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      <!-- Subtle holographic perspective floor -->
      <ellipse cx="90" cy="140" rx="74" ry="8" fill="none" stroke="rgba(46,168,102,0.28)" stroke-width="1"/>
      <line x1="8" y1="140" x2="172" y2="140" stroke="#1f3527" stroke-width="1.5"/>
      <!-- Trajectory motion arc -->
      ${guide.arc ? `<path d="${guide.arc}" fill="none" stroke="rgba(52,211,153,0.42)" stroke-width="2" stroke-dasharray="4 3"/>` : ""}
      ${extras.join("")}

      <!-- Shadow silhouette depth layer -->
      ${seg(f.hip, f.knee, 11, "rgba(0,0,0,0.45)")}
      ${seg(f.knee, f.ankle, 9, "rgba(0,0,0,0.45)")}

      <!-- Target muscle activation halo -->
      <circle cx="${focusPt[0].toFixed(1)}" cy="${focusPt[1].toFixed(1)}" r="${pulseR.toFixed(1)}" fill="rgba(52,211,153,0.16)" stroke="#34d399" stroke-width="1" opacity="0.8"/>

      <!-- Articulated glowing legs & torso & arms -->
      ${seg(f.hip, f.knee, 8.5, "#2ea866")}
      ${seg(f.knee, f.ankle, 7, "#1f7a4c")}
      ${seg(f.shoulder, f.hip, 11, "url(#torsoGrad)")}
      ${seg(f.shoulder, f.elbow, 6.5, "#6ee7b7")}
      ${seg(f.elbow, f.hand, 5.5, "#34d399")}

      <!-- Joints -->
      ${joint(f.hip, 4.5)}
      ${joint(f.knee, 3.8)}
      ${joint(f.shoulder, 4.5)}
      ${joint(f.elbow, 3.2)}

      <!-- Head -->
      <circle cx="${f.head[0].toFixed(1)}" cy="${f.head[1].toFixed(1)}" r="11" fill="#0c130f" stroke="#34d399" stroke-width="2.2" filter="url(#neonGreen)"/>
      ${propSvg}

      <!-- HUD Phase Badge -->
      <rect x="8" y="8" width="118" height="17" rx="4" fill="rgba(5,12,8,0.86)" stroke="#2ea866" stroke-width="1"/>
      <text x="14" y="19.5" fill="#6ee7b7" font-size="8.5" font-weight="800" letter-spacing="0.4">${phaseName}</text>
      <text x="172" y="19" text-anchor="end" fill="#8aa092" font-size="8" font-weight="700">${Math.round(progress * 100)}%</text>
    </svg>
  `;
}

export function startExerciseGuideAnimation(exerciseName, openModalFn, closeModalFn, escapeHtmlFn) {
  const guide = resolveExerciseGuide(exerciseName);
  let rafId = null;
  let playing = true;
  let speed = 1;
  let progress = 0;
  let dir = 1;
  let lastTime = performance.now();

  openModalFn(`
    <div class="section-header" style="margin-bottom:8px;">
      <div>
        <div class="micro-label" style="color:#6ee7b7;">60FPS BIOMECHANICAL FORM GUIDE</div>
        <div class="display-font" style="font-size:18px;">${escapeHtmlFn(exerciseName)}</div>
      </div>
      <button id="guide-close-btn" class="sq-icon-btn">✕</button>
    </div>
    <div id="ex-guide-stage">${drawSmoothFigureSvg(guide.frames[0], 0, guide)}</div>
    <input id="guide-scrub" type="range" min="0" max="100" value="0" style="width:100%;margin:8px 0 6px;accent-color:#2ea866;" />
    <div style="display:flex;gap:6px;margin-bottom:10px;">
      <button id="guide-phase-toggle" class="btn btn-cream btn-sm" style="flex:2;">⏸ Pause</button>
      <button id="guide-speed-05" class="btn btn-ghost btn-sm" data-spd="0.5">0.5×</button>
      <button id="guide-speed-1" class="btn btn-orange btn-sm" data-spd="1">1×</button>
      <button id="guide-speed-15" class="btn btn-ghost btn-sm" data-spd="1.5">1.5×</button>
    </div>
    <div class="micro-label" style="color:#6ee7b7;">TARGET: ${guide.muscles}</div>
    <div class="muted" style="font-size:11.5px;margin:4px 0;">⏱ <strong>Tempo:</strong> ${guide.tempo}</div>
    <div class="muted" style="font-size:11.5px;margin-bottom:8px;">🫁 <strong>Breathing:</strong> ${guide.breath}</div>
    <div class="micro-label" style="margin-bottom:4px;">EXECUTION CUES</div>
    <ol style="padding-left:18px;font-size:12px;line-height:1.5;display:flex;flex-direction:column;gap:5px;">
      ${guide.cues.map((c) => `<li>${c}</li>`).join("")}
    </ol>
  `);

  const scrub = document.getElementById("guide-scrub");
  const loop = (now) => {
    const stage = document.getElementById("ex-guide-stage");
    if (!stage) {
      if (rafId) cancelAnimationFrame(rafId);
      return;
    }
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (playing) {
      progress += dir * dt * 0.78 * speed;
      if (progress >= 1) { progress = 1; dir = -1; }
      if (progress <= 0) { progress = 0; dir = 1; }
      if (scrub) scrub.value = String(Math.round(progress * 100));
    }
    const f = interpolateFrame(guide.frames[0], guide.frames[1], progress);
    stage.innerHTML = drawSmoothFigureSvg(f, progress, guide);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  document.getElementById("guide-close-btn").onclick = () => {
    if (rafId) cancelAnimationFrame(rafId);
    closeModalFn();
  };
  document.getElementById("guide-phase-toggle").onclick = (e) => {
    playing = !playing;
    e.currentTarget.textContent = playing ? "⏸ Pause" : "▶ Play";
  };
  scrub.oninput = () => {
    playing = false;
    document.getElementById("guide-phase-toggle").textContent = "▶ Play";
    progress = Number(scrub.value) / 100;
  };
  document.querySelectorAll("[data-spd]").forEach((btn) => {
    btn.onclick = () => {
      speed = Number(btn.dataset.spd);
      document.querySelectorAll("[data-spd]").forEach((b) => {
        b.className = `btn btn-sm ${Number(b.dataset.spd) === speed ? "btn-orange" : "btn-ghost"}`;
      });
    };
  });
}
