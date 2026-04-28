# ⚡ List Tally

A mobile-first web app for tracking electrical finish quantities room by room — outlets, switches, plates, safety devices, lighting trim, and more.

## Features

- Room-by-room quantity tracking
- Category-organized item list with collapsible sections
- PDF report (opens browser print dialog)
- CSV export (Numbers / Excel)
- Backup & restore as JSON
- Data persists in browser localStorage
- Installable as a PWA (Add to Home Screen)

## Deploy to GitHub Pages

1. **Fork or push this repo to GitHub**

2. **Enable GitHub Pages with Actions:**
   - Go to your repo → Settings → Pages
   - Under "Source", select **GitHub Actions**
   - Save

3. **Push to `main`** — the workflow builds and deploys automatically.

Your site will be live at:
```
https://<your-username>.github.io/list-tally/
```

## Local Development

```bash
npm install
npm run dev
```

Then open http://localhost:5173

## Build

```bash
npm run build
```

Output goes to `dist/`.
