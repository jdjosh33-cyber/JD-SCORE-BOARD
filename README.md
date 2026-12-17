# JD SCORE BOARD

Football & futsal live match scoring web application built with React, Vite, and Tailwind CSS.

## Local Development
```bash
npm ci
npm run dev
```

## Production Build
```bash
npm run build
```
The production files are written to `dist/`.

## Free Deployment
- **Vercel Hobby:** Push this project to a Git provider, import the repository in Vercel, and deploy. Vercel detects Vite automatically; use `npm run build` as the build command and `dist` as the output directory if prompted. No server or environment variables are required.
- **Netlify:** Build command: `npm run build`; publish directory: `dist`.
- **GitHub Pages:** Because `vite.config.js` uses `base: './'`, you can publish the `dist/` folder directly to GitHub Pages.
