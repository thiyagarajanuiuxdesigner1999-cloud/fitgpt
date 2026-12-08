# Publishing FitGPT on Google Play and the App Store

This is the release checklist for FitGPT 1.0. Work through it top to bottom.

---

## 0. Before you submit anything (both stores)

| # | Item | Why | Status |
|---|---|---|---|
| 1 | **Upgrade the backend** on Render: web service to *Starter* (~$7/mo) and the database to a paid plan (or move `DATABASE_URL` to Neon/Supabase) | Free web services sleep (50 s cold start → reviewers see a broken app); free Postgres is deleted after 30 days | ☐ |
| 2 | **Add `OPENAI_API_KEY`** in Render → fitgpt → Environment | Without it the coach runs in demo mode with canned answers; reviewers reject apps that feel like placeholders | ☐ |
| 3 | **Create a support email** (e.g. a new Gmail like `fitgpt.support@…`) | Both stores require a contact email; the privacy policy points to it | ☐ |
| 4 | **Create a reviewer test account** in the live app (e.g. `review@…` + password) | Both stores require login credentials to review apps with sign-in | ☐ |
| 5 | **Confirm the app ID** `com.thiyagarajan.fitgpt` in `frontend/capacitor.config.json` | It can never change after the first upload | ☐ |
| 6 | (Optional) Replace `frontend/assets/icon-only.png` (1024×1024, no transparency) and `icon-foreground.png` with your own design | Icons are generated from these on every build | ☐ |

Already done in the code:
- ✅ In-app **account deletion** (Account → Delete account) – required by Apple guideline 5.1.1(v) and Google Play's account-deletion policy
- ✅ **Privacy Policy**: `https://fitgpt-acxu.onrender.com/privacy.html`
- ✅ **Terms of Use** with medical disclaimer: `https://fitgpt-acxu.onrender.com/terms.html`
- ✅ HTTPS only, passwords hashed, rate limiting, per-user data isolation
- ✅ Android target SDK 36 (Google Play requirement since 31 Aug 2026)
- ✅ Safe-area layout for notches / edge-to-edge Android 16

---

## 1. Google Play (Android)

### 1.1 One-time setup
1. Create a **Google Play Console** account: https://play.google.com/console – $25 one-time, ID verification takes 1–3 days.
   - **Personal accounts created after Nov 2023 must run a closed test with at least 12 testers for 14 days** before production access. Plan for this.
2. Create an **upload key** on any computer with Java installed:
   ```bash
   keytool -genkeypair -v -keystore fitgpt-upload.jks -alias fitgpt -keyalg RSA -keysize 2048 -validity 10000
   ```
   Keep `fitgpt-upload.jks` and its passwords somewhere safe (password manager + backup). Never commit it.
3. Add four **GitHub secrets** (repo → Settings → Secrets and variables → Actions → New repository secret):
   | Name | Value |
   |---|---|
   | `ANDROID_KEYSTORE_BASE64` | output of `base64 -w0 fitgpt-upload.jks` (macOS: `base64 -i fitgpt-upload.jks`) |
   | `ANDROID_KEYSTORE_PASSWORD` | keystore password |
   | `ANDROID_KEY_ALIAS` | `fitgpt` |
   | `ANDROID_KEY_PASSWORD` | key password |
4. Push any commit (or run *Actions → Android app → Run workflow*). The run now also produces **`fitgpt-release-aab`** – download it from the run's Artifacts.

### 1.2 Create the app in Play Console
- App name: **FitGPT – AI Fitness Coach** · Default language: English · App · Free
- Upload the `.aab` to **Testing → Closed testing** first (see the 12-tester rule), then promote to Production.
- Enrol in **Play App Signing** (default) – Google keeps the app signing key; yours is only the upload key.

### 1.3 Store listing
- **Short description (≤80 chars):**
  `Your AI fitness coach: real-time answers, workout plans and progress tracking.`
- **Full description:** see section 3.
- **Graphics:** app icon 512×512 PNG (use `frontend/public/icon.png` scaled up or export from `assets/icon-only.png`), feature graphic 1024×500, at least 2 phone screenshots (1080×1920 recommended).
- **Category:** Health & Fitness · **Contact email:** your support email · **Privacy policy:** the URL above.

### 1.4 App content forms (Policy → App content)
| Form | Answer |
|---|---|
| Privacy policy | `https://fitgpt-acxu.onrender.com/privacy.html` |
| Ads | No ads |
| App access | Restricted – give the reviewer test account from step 0.4 |
| Content rating | Questionnaire → Health/fitness reference app, no violence/sexual content/gambling; mention AI chat that is filtered by the provider |
| Target audience | 18+ (or 16+); **not** designed for children |
| Health apps declaration | Fitness / nutrition information; not a medical device |
| Data safety | see table below |
| Account deletion | In-app: Account → Delete account. Web URL: privacy page section 6 |
| Government / financial features | None |

**Data safety answers**
| Data type | Collected | Shared | Purpose | Optional? |
|---|---|---|---|---|
| Name, Email address | Yes | No | Account management | Required |
| Health & fitness → Fitness info (height, weight, activity, goal) | Yes | No* | App functionality, personalisation | Required for targets |
| Personal info → Other (age, sex) | Yes | No* | App functionality | Required |
| Messages → Other in-app messages (coach chat) | Yes | No* | App functionality | Optional (only if you chat) |
| App info & performance → Crash logs / diagnostics | Yes | No | Analytics-free error logs | Required |
- Data is **encrypted in transit**: Yes · Users **can request deletion**: Yes (in-app).
- *Processing by service providers (Render, OpenAI) acting on your behalf is **not** "sharing" under Play's definition.

---

## 2. Apple App Store (iOS)

### 2.1 What you need
- **Apple Developer Program** – $99/year: https://developer.apple.com/programs/ (individual enrolment needs an Apple ID with 2FA; approval 1–2 days).
- **A Mac with Xcode 26+** (App Store Connect rejects uploads from older Xcode). No Mac? Use a cloud Mac build service such as Codemagic or Ionic Appflow, or a rented Mac (MacinCloud).

### 2.2 Build and upload (on the Mac)
```bash
git clone https://github.com/thiyagarajanuiuxdesigner1999-cloud/fitgpt.git
cd fitgpt/frontend
npm install
npm run build:mobile
npx cap add ios                 # first time only, then commit the ios/ folder
npx capacitor-assets generate --ios
npx cap sync ios
npx cap open ios                # opens Xcode
```
In Xcode: select the **App** target → *Signing & Capabilities* → tick *Automatically manage signing* and choose your team → set *Version* `1.0.0` and *Build* `1` → choose **Any iOS Device** → *Product → Archive* → *Distribute App → App Store Connect → Upload*.

### 2.3 App Store Connect
- Create the app: name **FitGPT – AI Fitness Coach**, bundle ID `com.thiyagarajan.fitgpt`, SKU `fitgpt-001`.
- **Subtitle (≤30):** `AI coach, plans & progress`
- **Category:** Health & Fitness · **Age rating:** answer the questionnaire honestly (no mature content, no unrestricted web access); mention the AI coach in the review notes.
- **Privacy Policy URL:** the URL above · **Support URL:** GitHub repo or a simple page with your support email.
- **App Privacy ("nutrition label")**: Data linked to the user, **not** used for tracking: Contact info (name, email), Health & Fitness (fitness data), User content (other user content = chat), Diagnostics. Purpose: App functionality.
- **Screenshots:** 6.9" iPhone (1320×2868) required; 13" iPad only if you ship for iPad.
- **Review notes** (paste):
  > FitGPT is an AI fitness coach. Sign in with the test account below. The Coach tab streams answers from OpenAI's API in real time; Workout Plan generates a saved weekly plan; Progress logs weight with a chart; Account → Delete account permanently deletes the account and all data. FitGPT gives general fitness information only and shows a medical disclaimer in its Terms.
  > Test account: (email) / (password)

### 2.4 Common rejection risks and how FitGPT handles them
| Guideline | Risk | Mitigation |
|---|---|---|
| 4.2 Minimum functionality | "Just a website in a wrapper" | Native icon and splash, personalised AI, plans, progress tracking. Consider adding local notifications ("time to log your weight") for v1.1 |
| 5.1.1(v) Account deletion | Must be in-app | ✅ Account → Delete account |
| 1.4.1 Physical harm / health | Fitness advice could be unsafe | ✅ Medical disclaimer in Terms + coach prompt refuses crash diets and refers to professionals; calorie floor of 1200/1500 kcal |
| 2.1 App completeness | Demo mode / backend asleep | Do steps 0.1 and 0.2 first |
| 5.1.2 Data use | AI provider | ✅ Privacy policy names OpenAI and what is sent |

---

## 3. Full description (both stores)

```
FitGPT is your personal AI fitness coach – ask anything about training, food and recovery and get answers in real time.

• AI COACH – Chat with a coach that knows your age, weight, activity and goal. Answers stream in as they're written.
• WORKOUT PLANS – Generate a weekly plan for home, dumbbells or the gym, matched to your experience and time. Save and revisit your plans.
• PROGRESS TRACKING – Log your weight and see your trend on a chart.
• DAILY TARGETS – See your calories, protein, water and BMI update instantly as you edit your profile.
• PRIVATE BY DESIGN – No ads, no tracking. Delete your account and all your data any time in the app.

FitGPT provides general fitness information and is not medical advice. Talk to a doctor before starting a new diet or exercise programme.
```

Keywords (App Store, ≤100 chars): `fitness,workout,ai coach,gym,calorie,protein,weight loss,training plan,home workout,personal trainer`

---

## 4. Releasing updates
1. Make changes, push to `main` → CI tests run, Android workflow builds a new `.aab` with a higher version code automatically.
2. Render redeploys the backend (use *Manual Deploy → Deploy latest commit* if auto-deploy is off).
3. Upload the new `.aab` in Play Console; for iOS bump *Build* in Xcode, archive and upload.
4. Backend changes must stay backward compatible – older app versions keep calling the same API.

---

## 5. FitGPT Pro (subscriptions)

**Free plan limits** (change with env vars on Render, no code change): `FREE_CHAT_LIMIT=5` per day, `FREE_PLAN_LIMIT=1` per week, `FREE_MEAL_SCAN_LIMIT=2` per day, `FREE_HISTORY_DAYS=30`. Days reset at midnight in `APP_TZ` (default Asia/Kolkata).

**Products** (create the same IDs in both stores):
| Product ID | Type | Price (suggested) | Trial |
|---|---|---|---|
| `fitgpt_pro_yearly` | Auto-renewing subscription, 1 year | ₹1,999 | 7 days |
| `fitgpt_pro_monthly` | Auto-renewing subscription, 1 month | ₹299 | – |

**Setup**
1. Google Play Console → *Monetize → Subscriptions* → create both products (needs a payments profile linked to your bank account).
2. App Store Connect → *Subscriptions* → one group "FitGPT Pro" with both products; sign the Paid Apps agreement and add bank/tax details.
3. Create a free **RevenueCat** project (handles receipts from both stores): add the Android app (upload a Google service-account JSON) and the iOS app (App Store Connect API key), an entitlement `pro` with both products, and an offering `default`.
4. RevenueCat → *Integrations → Webhooks*: URL `https://<your-backend>/api/billing/revenuecat-webhook`, Authorization header `Bearer <long random secret>`. Put the same secret in Render as `REVENUECAT_WEBHOOK_SECRET`.
5. In the app, the RevenueCat SDK logs users in with their FitGPT user ID (`Purchases.logIn(userId)`), so purchases map to accounts and "Restore purchases" works on new devices.

**Store rules the paywall already follows:** price, billing period and trial length shown before purchase; auto-renew and cancellation terms; links to Terms and Privacy; a Restore purchases button; no misleading "free" claims. Free users always keep core tracking, so the app is still useful without paying.

## 6. Meal photos (camera)

- The Android build adds the `CAMERA` permission automatically (camera is optional, so phones without one can still install).
- Meal photos are shrunk to 1024 px on the phone, sent to OpenAI to estimate the foods, and **not stored** on the server. Declare this in Google Play's Data safety form ("Photos: collected, not shared, processed ephemerally, used for app functionality") and in Apple's privacy labels.
- On iOS, add `NSCameraUsageDescription` ("FITGPT uses the camera to estimate calories from your meal photos.") and `NSPhotoLibraryUsageDescription` to `ios/App/App/Info.plist` when you create the iOS project.
- Without `OPENAI_API_KEY` the server returns a sample estimate and the app says so. Optional: `OPENAI_VISION_MODEL` (defaults to `OPENAI_MODEL`).
