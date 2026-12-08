# FITGPT — handoff notes (for a new Claude session)

Updated 8 Dec 2026. Read this first, then continue with "Next batch" below.

**Not deployed yet:** everything after commit `7510444` (screens 57, 63–66, 69–72, 74–78, `/api/auth/export`, `/api/feedback`, chat language) is pushed and CI is green, but Render still runs `7510444`. Ask the owner, then Render → Manual Deploy → Deploy latest commit.

## Where things are
- **Live app:** https://fitgpt-acxu.onrender.com (Render service `srv-dcbpjvs9v7es73c5h140`, free plan; deploy from the Render dashboard → Manual Deploy → Deploy latest commit).
- **Code:** this repo (`thiyagarajanuiuxdesigner1999-cloud/fitgpt`), branch `main`. FastAPI backend in `backend/`, React + Vite frontend in `frontend/` (Capacitor for Android/iOS later).
- **Designs:** Figma file `XvnXzq28wSVfh6sRtVt0ve`. Page `354:2` has screens 01–62, page `632:2` has 63–93.
- **Portfolio:** Framer project `PwjV1po8kZcQxhP9eiE6`, live at https://miracle-menu-637233.framer.app. One change is saved but **not published yet**: the resume "Download PDF" button now links to the real PDF (`https://framerusercontent.com/assets/e3K3UabKUUofVeH2ztJmEOfRIM.pdf`). Framer's publish service said "Publishing is currently unavailable" on 8 Dec; just press Publish in Framer.
- **Plan:** the owner is not publishing to Google Play / App Store yet. Finish every screen on the live web app first (portfolio piece); store launch later.

## Screens built (89 of 93)
01–07, 11–17, 18–27, 28–42 (nutrition, coach, pain report, plan change), 43–49 (Muscle Lab), 50–56 (progress, weight, measurements, strength, history, profile, edit goal), 57 (reminder settings — `screens/More.jsx`), 58–62, 63–66 (privacy, delete account, policy — `progress/Privacy.jsx`; data export `GET /api/auth/export`), 68, 69–72 (units, language, devices, help — `screens/More.jsx`; coach language goes to `/api/chat`, support messages to `POST /api/feedback` → `feedback` table), 73, 74 (coach history — `coach/sessions.js` splits the message log into chats), 75–78 (Pro paywall, limit sheet, welcome, subscription — `pro/Pro.jsx`; purchase button shows "coming soon" until store billing/RevenueCat is set up), 79–93.

## Next batch (4 screens left)
14–17 are done (`frontend/src/assess/`: setup 13 → /assess → 3 steps → results → /assess/building creates the plan → Home shows the notification prompt once). Scores live in `assess/score.js` (tested in `score.test.mjs`).

1. **08 Verify OTP, 09 Forgot password, 10 Reset password, 67 Phone sign-in** — need an email/SMS provider; leave until the owner picks one.

## How each batch was done
1. Screenshot the Figma frames (`get_screenshot`) and match them.
2. Images: make temporary 2× copies in Figma (`use_figma`: clone → `rescale(2)` → move off-canvas), `get_screenshot` each, add the URLs to `frontend/figma-assets.json`, push — the **Figma assets** GitHub workflow downloads them into `frontend/src/assets/fig/`. Pull, convert to WebP in `frontend/src/assets/opt/`, delete the temp Figma copies.
3. Reuse the shared UI: `Header` and `usePlan` from `workouts/Workouts.jsx`; classes `wk__*` (workouts.css), `nu__*` (nutrition.css), `pg__*` (progress.css), `ml__*`/`pa__*` (musclelab.css); `.sheet` bottom sheets (screens/misc.css); `fg-btn` buttons (ui/theme.css).
4. Routes live in `frontend/src/App.jsx` (hash router, `ui/router.js`).
5. Check: bundle with esbuild, serve, and take Playwright screenshots at 402×874 with `/api/**` mocked. Pure logic has node tests: `frontend/src/progress/stats.test.mjs`, `frontend/src/workouts/adjust.test.mjs`, `frontend/src/assess/score.test.mjs`, `frontend/src/coach/sessions.test.mjs`. Backend tests run in GitHub CI (`backend/tests`).
6. Commit, push, wait for CI, then Render manual deploy.

## Rules the owner set
- Never type passwords, API keys or one-time codes; the owner does that.
- Ask before publishing or deploying anything public, and before posting on LinkedIn/Naukri.
- Don't commit secrets.

## Owner's other to-dos (not code)
- Upload the new resume in LinkedIn → Settings → Job application settings (LinkedIn blocks automated upload).
- Later, for launch: paid Render plan, OpenAI key in Render env (`OPENAI_API_KEY`), Play/Apple developer accounts, RevenueCat, signing keys. See `docs/STORE_RELEASE.md`.
