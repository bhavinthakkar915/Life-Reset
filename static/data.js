export const TRAIT_META = {
  discipline: { label: "Discipline", color: "#2ea866", icon: "⚡" },
  focus: { label: "Focus", color: "#8b5cf6", icon: "🎯" },
  strength: { label: "Strength", color: "#10b981", icon: "💪" },
  wisdom: { label: "Wisdom", color: "#38bdf8", icon: "📘" },
  confidence: { label: "Confidence", color: "#f43f5e", icon: "🔥" },
};

export const GOALS = [
  { id: "Total Overhaul", desc: "Balanced 66-day reset across sleep, water, exercise & mind" },
  { id: "Discipline & Focus", desc: "Deep work habits, anti-procrastination & consistency" },
  { id: "Dopamine Detox", desc: "Cut screen addiction & reclaim mental clarity" },
  { id: "Peak Fitness", desc: "Steps, strength workouts, hydration & nutrition" },
];

export const ASSESSMENT_QUESTIONS = [
  {
    key: "sleep",
    title: "Sleep Pillar",
    prompt: "How consistent is your sleep schedule right now?",
    low: "Chaotic (<6h)",
    high: "Dialed in (8h)",
  },
  {
    key: "water",
    title: "Water Pillar",
    prompt: "How much water do you drink daily?",
    low: "Barely any",
    high: "2.5L+ daily",
  },
  {
    key: "exercise",
    title: "Exercise Pillar",
    prompt: "How often do you train or hit 8,000+ daily steps?",
    low: "Sedentary",
    high: "5+ days/wk",
  },
  {
    key: "focus",
    title: "Mind & Focus Pillar",
    prompt: "Can you work 45 minutes without checking your phone?",
    low: "Distracted fast",
    high: "Laser focus",
  },
  {
    key: "screen",
    title: "Screen Time Pillar",
    prompt: "How well do you resist mindless scrolling?",
    low: "4+ hrs/day",
    high: "Strict control",
  },
  {
    key: "hygiene",
    title: "Hygiene & Routine Pillar",
    prompt: "How structured is your morning shower & space reset?",
    low: "Unstructured",
    high: "Locked in",
  },
  {
    key: "reading",
    title: "Learning Habit",
    prompt: "How frequently do you read or study intentionally?",
    low: "Rarely",
    high: "Every day",
  },
];

export const MINDSET_CARDS = [
  {
    id: "c_disc_1",
    trait: "discipline",
    title: "The 66-Day Threshold",
    quote: "Motivation starts the engine; discipline keeps the wheels turning when the road gets steep.",
    author: "Life Reset Protocol",
  },
  {
    id: "c_focus_1",
    trait: "focus",
    title: "Attention Is Currency",
    quote: "Every notification you ignore is a vote cast for the person you are becoming.",
    author: "Deep Work Codex",
  },
  {
    id: "c_str_1",
    trait: "strength",
    title: "Friction Builds Armor",
    quote: "You do not rise to the level of your wishes; you fall to the level of your daily training.",
    author: "Iron Mindset",
  },
  {
    id: "c_wis_1",
    trait: "wisdom",
    title: "Compound Pages",
    quote: "Ten pages a day equals twelve books a year. Small intellectual deposits create unfair advantages.",
    author: "Scholar's Creed",
  },
  {
    id: "c_conf_1",
    trait: "confidence",
    title: "Kept Promises",
    quote: "Self-confidence is the natural byproduct of keeping the promises you made to yourself.",
    author: "Core Identity",
  },
  {
    id: "c_disc_2",
    trait: "discipline",
    title: "Never Miss Twice",
    quote: "One slip is an anomaly; two slips in a row starts a new habit. Reset immediately.",
    author: "Habit Architecture",
  },
  {
    id: "c_focus_2",
    trait: "focus",
    title: "Single-Task Mastery",
    quote: "Protect the first 60 minutes of your morning before the world hands you its agenda.",
    author: "Monk Mode",
  },
  {
    id: "c_str_2",
    trait: "strength",
    title: "Energy Precedes Output",
    quote: "Hydrate, move, and sleep well—your nervous system is the hardware behind every ambition.",
    author: "Vitality Rule",
  },
  {
    id: "c_wis_2",
    trait: "wisdom",
    title: "Control the Controllable",
    quote: "Waste no time arguing what a disciplined person should do—simply execute the next quest.",
    author: "Marcus Aurelius (Adapted)",
  },
  {
    id: "c_conf_2",
    trait: "confidence",
    title: "Hard Mode Standard",
    quote: "Comfort negotiates with your potential. Choose the harder standard and watch fear shrink.",
    author: "Apex League",
  },
];

export const BOOK_SUMMARIES = [
  {
    id: "b_atomic",
    title: "Atomic Habits",
    author: "James Clear",
    readTime: "4 min",
    trait: "discipline",
    takeaways: [
      "Tiny 1% daily improvements compound massively over a 66-day horizon.",
      "Make good habits obvious, attractive, easy, and satisfying; invert the rules for bad habits.",
      "Focus on identity change ('I am someone who never misses a workout') rather than outcomes.",
    ],
  },
  {
    id: "b_deepwork",
    title: "Deep Work",
    author: "Cal Newport",
    readTime: "5 min",
    trait: "focus",
    takeaways: [
      "Cognitively demanding work done without distraction creates rare, high-value skill.",
      "Attention residue from quick phone checks cuts peak cognitive output for 20+ minutes.",
      "Schedule fixed focus blocks and use a strict shutdown ritual at night.",
    ],
  },
  {
    id: "b_dopamine",
    title: "Dopamine Nation",
    author: "Dr. Anna Lembke",
    readTime: "4 min",
    trait: "confidence",
    takeaways: [
      "Constant high-dopamine feeds tilt the pleasure-pain balance toward anxiety and restlessness.",
      "Intentional friction and digital detox reset baseline sensitivity so real work feels rewarding.",
      "Radical honesty and self-binding rules beat raw willpower in tempting environments.",
    ],
  },
  {
    id: "b_canthurtme",
    title: "Can't Hurt Me",
    author: "David Goggins",
    readTime: "4 min",
    trait: "strength",
    takeaways: [
      "The 40% Rule: when your mind tells you that you're done, you've only tapped ~40% of capacity.",
      "Build a 'Cookie Jar' of past hardships overcome to draw strength during tough days.",
      "Callousing the mind requires deliberate discomfort every single week.",
    ],
  },
  {
    id: "b_meditations",
    title: "Meditations",
    author: "Marcus Aurelius",
    readTime: "3 min",
    trait: "wisdom",
    takeaways: [
      "You have power over your mind—not outside events. Realize this and you will find strength.",
      "Treat obstacles as the raw material for practicing virtue and composure.",
      "Perform every action as if it matters, free from distraction and complaint.",
    ],
  },
];

export const PHASES = [
  { id: 1, range: "Days 1–22", name: "Destruction", subtitle: "Break autopilot & build baseline reps" },
  { id: 2, range: "Days 23–44", name: "Instillation", subtitle: "Progressive weekly scaling & deeper focus" },
  { id: 3, range: "Days 45–66", name: "Integration", subtitle: "Identity lock-in & high-tier mastery" },
];

export const DISTRACTING_APPS = [
  "Instagram",
  "TikTok",
  "YouTube Shorts",
  "X / Twitter",
  "Reddit",
  "Netflix",
  "Twitch",
  "Mobile Games",
];

export const MEAL_PRESETS = [
  { label: "Grilled Chicken Bowl", calories: 480 },
  { label: "Eggs & Avocado Toast", calories: 380 },
  { label: "Protein Shake & Oats", calories: 340 },
  { label: "Salmon Rice Plate", calories: 560 },
];
