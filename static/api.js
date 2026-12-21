export async function apiGet(path) {
  const res = await fetch(path);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "Request failed");
  return data;
}

export async function apiPost(path, body = {}) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "Request failed");
  return data;
}

export function showToast(message, variant = "normal") {
  const container = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = `toast ${variant === "penalty" ? "penalty" : ""}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

export function spawnXpBurst(text, x, y) {
  const layer = document.getElementById("xp-burst-layer");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = "xp-float-pop";
  el.textContent = text;
  const cx = typeof x === "number" ? x : window.innerWidth / 2;
  const cy = typeof y === "number" ? y : window.innerHeight / 2;
  el.style.left = `${cx}px`;
  el.style.top = `${cy}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

export function showLevelUpCelebration(level, avatar) {
  const overlay = document.getElementById("levelup-overlay");
  if (!overlay) return;
  const img = avatar?.image || "/avatars/shadow_hunter.jpg";
  const title = avatar?.title || "Hunter";
  overlay.innerHTML = `
    <div class="levelup-card">
      <div class="shockwave-ring"></div>
      <div class="shockwave-ring delay"></div>
      <img class="levelup-avatar" src="${escapeHtml(img)}" alt="Level Up" />
      <div class="micro-label" style="color:#6ee7b7;letter-spacing:2px;margin-top:10px;">SYSTEM ASCENSION</div>
      <div class="display-font levelup-num">LEVEL ${level}</div>
      <div class="muted" style="margin:4px 0 14px;">${escapeHtml(title)} Aura Intensifies</div>
      <button id="levelup-close" class="btn btn-orange btn-full">CONTINUE →</button>
    </div>
  `;
  overlay.classList.remove("hidden");
  document.getElementById("levelup-close").onclick = () => overlay.classList.add("hidden");
  setTimeout(() => {
    if (!overlay.classList.contains("hidden")) overlay.classList.add("hidden");
  }, 4500);
}

export function initForestParticles() {
  const canvas = document.getElementById("forest-particles");
  if (!canvas || !canvas.getContext) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = canvas.getContext("2d");
  const count = 28;
  const motes = [];

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  for (let i = 0; i < count; i++) {
    motes.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.2 + Math.random() * 2.4,
      vy: 0.22 + Math.random() * 0.45,
      vx: (Math.random() - 0.5) * 0.3,
      a: 0.18 + Math.random() * 0.48,
      p: Math.random() * Math.PI * 2,
    });
  }

  const tick = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const m of motes) {
      m.y -= m.vy;
      m.x += m.vx + Math.sin(m.p) * 0.15;
      m.p += 0.02;
      if (m.y < -10) {
        m.y = canvas.height + 10;
        m.x = Math.random() * canvas.width;
      }
      const alpha = m.a * (0.65 + 0.35 * Math.sin(m.p * 2));
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(46, 168, 102, ${alpha.toFixed(3)})`;
      ctx.shadowColor = "rgba(52, 211, 153, 0.7)";
      ctx.shadowBlur = 10;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export function openModal(html) {
  const backdrop = document.getElementById("modal-backdrop");
  const box = document.getElementById("modal-box");
  box.innerHTML = html;
  backdrop.classList.remove("hidden");
}

export function closeModal() {
  document.getElementById("modal-backdrop").classList.add("hidden");
}

export function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
