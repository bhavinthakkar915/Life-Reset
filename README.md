# LifeReset — 66-Day Habit RPG

Zero-dependency Python 3 + SQLite web app/PWA with:
- 66-day progressive daily quests & challenges (Forest Green & Black theme)
- 9 selectable anime avatars with evolving 5-tier aura animations (XP & Power Level)
- 20 workout programs (strictly isolated Upper/Lower/Full Kettlebell, Anime, Gym, Calisthenics), live sets/reps memory, 3D holographic muscle recovery map, and 60fps exercise form guides
- Daily calories balance, food log with macros, steps, hydration, and sleep tracker
- Fitbit Air / Google Health JSON & CSV import, `health_inbox/` auto-sync, rewards, and automatic penalty/recovery tasks

> **Note on GitHub Pages:** GitHub Pages only serves static HTML/CSS/JS files and cannot run Python (`server.py`) or SQLite (`lifereset.db`). To host the full app from GitHub, push this repo to GitHub and connect it to **Render**, **Railway**, or any **Docker** host using the included config files.

## 1. Push to GitHub

```bash
cd /Users/bhavinthakkar/.gemini/antigravity/scratch/lifereset
git init
git add .
git commit -m "Initial LifeReset commit"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

`.gitignore` excludes `lifereset.db` and any personal files dropped in `health_inbox/` so your private data is never committed.

## 2. Host from GitHub

### Option A: Render (Easiest — included `render.yaml`)
1. Go to [render.com](https://render.com) → **New +** → **Blueprint** (or **Web Service**).
2. Connect your GitHub repository.
3. Render automatically reads `render.yaml` (`python3 server.py`, health check `/healthz`).
   - *Persistence note:* On Render's free tier, the filesystem resets on redeploy/sleep. To persist `lifereset.db` across redeploys, upgrade to a paid plan with a **Persistent Disk** mounted at `/data` and set `LIFERESET_DB_PATH=/data/lifereset.db`.

### Option B: Railway / Heroku (included `Procfile`)
1. Create a new project connected to your GitHub repo.
2. It detects `Procfile` (`web: python3 server.py`) and automatically sets `PORT`.
3. Optional: attach a volume at `/data` and set `LIFERESET_DB_PATH=/data/lifereset.db`.

### Option C: Docker (Fly.io, Cloud Run, VPS)
```bash
docker build -t lifereset .
docker run -d -p 8765:8765 -e LIFERESET_DB_PATH=/data/lifereset.db -v lifereset_data:/data lifereset
```

## 3. Run Locally

```bash
python3 server.py
```
Open `http://127.0.0.1:8765`.

## 4. Tests & CI

GitHub Actions (`.github/workflows/ci.yml`) runs on every push and PR:
```bash
python3 -m py_compile server.py tests/test_server.py
python3 -m unittest discover -s tests -v
```
