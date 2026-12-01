# 🚀 Deploy Chaos Verse to the Cloud (HTTPS + Phone QR Anywhere!)

Hosting Chaos Verse in the cloud gives you a public **`https://`** URL that works seamlessly over **airport Wi-Fi, VPNs, 5G, and remote friends' devices** — and the in-game **QR Code** automatically switches to your public HTTPS URL so iPhone & Android phones can join as Controllers or Crowd Spectators from anywhere!

---

## Option A: Render.com (Easiest — Free Tier, Zero CLI Required)

1. Push this folder to a **GitHub** repo (public or private):
   ```bash
   git init
   git add .
   git commit -m "Chaos Verse cloud deploy"
   # Create a new repo on github.com, then:
   git remote add origin https://github.com/<YOUR_USER>/chaos-verse.git
   git branch -M main
   git push -u origin main
   ```
2. Go to [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint**.
3. Connect your `chaos-verse` GitHub repo — Render automatically reads **`render.yaml`** and deploys your live HTTPS server!
4. Open your live link (e.g. `https://chaos-verse.onrender.com`) on your laptop/TV and scan the **📱 QR / Crowd** code from any phone on 5G or Wi-Fi!

*(Note: Render's free tier spins down after 15 minutes of inactivity and wakes up in ~30s on the first page load.)*

---

## Option B: Fly.io (Fast Global WebSockets via CLI)

1. Install Fly CLI (`brew install flyctl`) and sign in (`fly auth login`).
2. Inside the `Chaos Verse` folder, run:
   ```bash
   fly launch --copy-config --no-deploy
   fly deploy
   ```
3. Open your live `https://<app-name>.fly.dev` URL!

---

## Option C: Railway.app (1-Click GitHub Deploy)

1. Push to GitHub (same as Option A step 1).
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub Repo** → select `chaos-verse`.
3. Railway automatically detects the **`Dockerfile`** and generates a public HTTPS domain!
