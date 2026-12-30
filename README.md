# yutaev

Pac-Man themed personal portfolio, writeups & DFIR/bug bounty site for **Muhamed Ashraf** — Cyber Security Engineer, Bug Hunter & Digital Forensics Investigator.

- **Live site (GitHub Pages):** https://yut3ev.github.io
- **Playable Pac-Man arcade:** https://yut3ev.github.io/play
- **Admin panel:** https://yut3ev.github.io/admin

## Features

- Classic Pac-Man arcade UI (`Press Start 2P`, `VT323`, `JetBrains Mono`, CRT scanlines, ghost sprites, hero intermission animation, and playable Pac-Man mini-game)
- Writeups (Bug Bounty, CTF, DFIR, Research) with category filter, search, tags, Markdown rendering, syntax highlighting, TOC & reading progress bar
- Projects, Certificates (as bonus fruits), Skills (power-up bars), Experience (high-score table), and Social links
- Dual-mode **Admin Panel (`/admin`)**:
  - **GitHub Pages mode (online):** Logs in with a Fine-grained GitHub Personal Access Token (`Contents: Read and write` on `yut3ev.github.io`). Edits commit directly to `public/data/site.json`, uploads commit to `public/uploads/`, and GitHub Actions redeploys automatically.
  - **Local Node.js mode (`npm start`):** Runs with Express + local JSON storage (`data/db.json`) and password authentication.

## Local Development

```bash
npm install
npm start
```

- Site: `http://localhost:3000`
- Admin: `http://localhost:3000/admin` (initial password is printed in the terminal and saved in `data/initial-admin-password.txt`, which is gitignored)

## Reset Local Admin Password

```bash
npm run reset-password -- "YourNewStrongPassword"
```
