import { useEffect, useRef, useState } from "react";
import { getHealth, getToken, me, saveProfile, setToken, setUnauthorizedHandler } from "./api.js";
import Splash from "./screens/Splash.jsx";
import Intro from "./screens/Intro.jsx";
import Login from "./screens/Login.jsx";
import SignUp from "./screens/SignUp.jsx";
import Welcome from "./screens/Welcome.jsx";
import { BodyScreen, DEFAULT_DRAFT, GoalScreen, TrainingScreen } from "./screens/Setup.jsx";
import { navigate, useRoute } from "./ui/router.js";
import AppShell from "./ui/AppShell.jsx";
import Home from "./screens/Home.jsx";
import { AssessComposition, AssessFitness, AssessIntro, AssessMeasure, AssessResults, BuildingPlan, NotificationPrompt } from "./assess/Assess.jsx";
import { CoachChat, CoachHome } from "./screens/Coach.jsx";
import { ProScreen, SubscriptionScreen, WelcomeProScreen } from "./pro/Pro.jsx";
import { CoachHistory, DevicesScreen, HelpScreen, LanguageScreen, ReminderSettingsScreen, UnitsScreen } from "./screens/More.jsx";
import Notifications from "./screens/Notifications.jsx";
import Settings from "./screens/Settings.jsx";
import { ExerciseScreen, PlanScreen, SessionScreen, WorkoutRunner } from "./workouts/Workouts.jsx";
import { CameraScreen, CustomFoodScreen, FoodSearchScreen, MealDraftScreen, MealSavedScreen, NutritionScreen, PlannedMealScreen, PortionScreen, TargetsScreen, WaterScreen } from "./nutrition/Nutrition.jsx";
import { PainScreen, PlanChangeScreen, getQuick } from "./workouts/Adjust.jsx";
import { MuscleLabScreen, MuscleScreen } from "./musclelab/MuscleLab.jsx";
import { quickSession } from "./musclelab/data.js";
import { CalendarScreen, EditPlanScreen, HistoryScreen, LibraryScreen, PastWorkoutScreen, WorkoutSettingsScreen } from "./workouts/Manage.jsx";
import { AchievementsScreen, MeasurementsScreen, PhotosScreen, ProgressScreen, StrengthScreen, WeightScreen } from "./progress/Progress.jsx";
import { ChangePasswordScreen, EditGoalScreen, EditProfileScreen, ProfileScreen } from "./progress/Profile.jsx";
import { DeleteAccountScreen, PolicyScreen, PrivacyScreen } from "./progress/Privacy.jsx";

const DEFAULT_PROFILE = {
  age: 25, sex: "male", height_cm: 170, weight_kg: 70, activity: "moderate", goal: "maintain",
};
const isValid = (p) => p.age >= 16 && p.age <= 100 && p.height_cm >= 100 && p.height_cm <= 250
  && p.weight_kg >= 30 && p.weight_kg <= 300;

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [health, setHealth] = useState(null);
  const profileLoaded = useRef(false);
  const route = useRoute();
  const [splashDone, setSplashDone] = useState(false);
  const [draft, setDraftState] = useState(() => {
    try { return { ...DEFAULT_DRAFT, ...JSON.parse(localStorage.getItem("fitgpt-setup") || "{}") }; } catch { return DEFAULT_DRAFT; }
  });
  const setDraft = (d) => { setDraftState(d); try { localStorage.setItem("fitgpt-setup", JSON.stringify(d)); } catch { /* optional */ } };

  function logout() {
    setToken(null);
    setUser(null);
    profileLoaded.current = false;
    navigate("/", { replace: true });
  }

  function signedIn(u) {
    setUser(u);
    setProfile(u.profile || DEFAULT_PROFILE);
    profileLoaded.current = Boolean(u.profile); // don't auto-save defaults before setup is done
  }

  useEffect(() => {
    setUnauthorizedHandler(logout);
    getHealth().then(setHealth).catch(() => setHealth({ status: "down" }));
    if (getToken()) {
      me().then(signedIn).catch(logout).finally(() => setChecking(false));
    }
  }, []);

  // Save profile changes to the account (debounced)
  useEffect(() => {
    if (!user || !profileLoaded.current || !isValid(profile)) return;
    const id = setTimeout(() => saveProfile(profile).catch(() => {}), 800);
    return () => clearTimeout(id);
  }, [profile, user]);


  // Launch: splash until the session check finishes (and at least the splash animation)
  if (checking || !splashDone) {
    return <Splash onDone={() => setSplashDone(true)} />;
  }

  if (!user) {
    const onAuth = ({ access_token, user: u }) => {
      setToken(access_token); signedIn(u);
      navigate(u.profile ? "/" : "/setup/goal", { replace: true });
    };
    if (route === "/login") return <Login onAuth={onAuth} />;
    if (route === "/signup") return <SignUp onAuth={onAuth} />;
    if (route.startsWith("/welcome/")) return <Welcome step={Number(route.split("/")[2]) || 1} />;
    return <Intro />;
  }

  // New account: 11–13 setup before entering the app
  if (!user.profile) {
    if (route === "/setup/body") return <BodyScreen draft={draft} setDraft={setDraft} />;
    if (route === "/setup/training") {
      return <TrainingScreen draft={draft} setDraft={setDraft} onDone={(u) => {
        signedIn(u); try { localStorage.removeItem("fitgpt-setup"); } catch { /* optional */ }
        navigate("/assess", { replace: true });
      }} />;
    }
    return <GoalScreen draft={draft} setDraft={setDraft} />;
  }

  // Signed in: new FITGPT shell. Home is the new 18 design; the other tabs reuse the
  // existing working screens until their Figma versions (21+, 38+, 50+, 55+) are built.
  const [path, query = ""] = route.split("?");
  const section = path.split("/")[1] || "home";
  // 75 / 77 Pro paywall and welcome, full screen
  if (section === "pro") return path === "/pro/welcome" ? <WelcomeProScreen /> : <ProScreen />;
  // 14–16 body assessment and plan building, full screen (no tab bar)
  if (section === "assess") {
    const step = path.split("/")[2];
    if (step === "1") return <AssessMeasure profile={profile} />;
    if (step === "2") return <AssessComposition profile={profile} />;
    if (step === "3") return <AssessFitness />;
    if (step === "results") return <AssessResults profile={profile} />;
    if (step === "building") return <BuildingPlan profile={profile} />;
    return <AssessIntro />;
  }
  if (section === "coach") {
    const q = new URLSearchParams(query).get("q") || "";
    return (
      <AppShell active="coach">
        {path === "/coach/chat" ? (() => {
          const qp = new URLSearchParams(query);
          const num = (k) => (qp.get(k) ? Number(qp.get(k)) : null);
          return <CoachChat key={`${qp.get("from")}-${qp.get("new")}`} profile={profile} initial={q} from={num("from")} to={num("to")} fresh={qp.get("new") === "1"} />;
        })() : path === "/coach/history" ? <CoachHistory /> : <CoachHome />}
      </AppShell>
    );
  }
  if (section === "home" || route === "/") {
    return <AppShell active="home"><Home user={user} profile={profile} onLogout={logout} /><NotificationPrompt /></AppShell>;
  }
  if (section === "notifications") {
    return <AppShell active="home"><Notifications profile={profile} /></AppShell>;
  }
  if (section === "plan") {
    const parts = path.split("/"); // /plan, /plan/day/N, /plan/day/N/go, /plan/ex/D/E
    const qp = new URLSearchParams(query);
    const swap = qp.get("swap");
    const dayQ = qp.get("day") == null ? null : Number(qp.get("day"));
    const screen = parts[2] === "quick" && parts[3] === "go" ? <WorkoutRunner dayIndex={`quick:${getQuick()?.focus || ""}`} quick={getQuick()} profile={profile} />
      : parts[2] === "pain" ? <PainScreen dayIndex={dayQ} />
      : parts[2] === "change" ? <PlanChangeScreen reason={qp.get("reason")} dayIndex={dayQ} />
      : parts[2] === "day" && parts[4] === "go" ? <WorkoutRunner dayIndex={Number(parts[3])} profile={profile} />
      : parts[2] === "day" ? <SessionScreen dayIndex={Number(parts[3])} profile={profile} />
        : parts[2] === "ex" ? <ExerciseScreen dayIndex={Number(parts[3])} exIndex={Number(parts[4])} />
          : parts[2] === "calendar" ? <CalendarScreen />
            : parts[2] === "edit" ? <EditPlanScreen />
              : parts[2] === "library" ? <LibraryScreen swap={swap == null ? null : Number(swap)} />
                : parts[2] === "settings" ? <WorkoutSettingsScreen />
                  : parts[2] === "history" && parts[3] ? <PastWorkoutScreen key={parts[3]} id={Number(parts[3])} profile={profile} />
                    : parts[2] === "history" ? <HistoryScreen />
                      : <PlanScreen key={query} profile={profile} rebuild={qp.get("rebuild") === "1"} />;
    return <AppShell active="plan" hideNav={parts[4] === "go" || (parts[2] === "quick" && parts[3] === "go")}>{screen}</AppShell>;
  }
  if (section === "nutrition") {
    const parts = path.split("/");
    const qp = new URLSearchParams(query);
    const sub = parts[2];
    const screen = sub === "camera" ? <CameraScreen />
      : sub === "meal" ? <MealDraftScreen />
        : sub === "portion" ? <PortionScreen index={Number(parts[3])} />
          : sub === "search" ? <FoodSearchScreen />
            : sub === "custom" ? <CustomFoodScreen name={qp.get("name") || ""} />
              : sub === "saved" ? <MealSavedScreen meal={qp.get("meal")} kcal={Number(qp.get("kcal")) || 0} day={qp.get("day")} />
                : sub === "water" ? <WaterScreen />
                  : sub === "targets" ? <TargetsScreen profile={profile} onProfile={setProfile} />
                    : sub === "plan" && parts[3] ? <PlannedMealScreen meal={parts[3]} day={qp.get("day")} />
                      : <NutritionScreen key={query} profile={profile} tab={qp.get("tab") || "today"} day={qp.get("day")} />;
    return <AppShell active="home">{screen}</AppShell>;
  }
  if (section === "settings") {
    const sub = path.split("/")[2];
    const screen = sub === "units" ? <UnitsScreen /> : sub === "language" ? <LanguageScreen />
      : sub === "devices" ? <DevicesScreen /> : sub === "help" ? <HelpScreen /> : sub === "notifications" ? <ReminderSettingsScreen /> : <Settings onLogout={logout} />;
    return <AppShell active="profile">{screen}</AppShell>;
  }
  if (section === "muscle-lab") {
    const [, , k, go] = path.split("/");
    if (k && go === "go") return <AppShell active="coach" hideNav><WorkoutRunner key={k} dayIndex={`muscle:${k}`} quick={quickSession(k)} profile={profile} /></AppShell>;
    return <AppShell active="coach">{k ? <MuscleScreen key={k} muscle={k} /> : <MuscleLabScreen />}</AppShell>;
  }
  if (section === "progress") {
    const sub = path.split("/")[2];
    const onLatestWeight = (w) => setProfile((p) => ({ ...p, weight_kg: w }));
    const screen = sub === "weight" ? <WeightScreen profile={profile} onLatestWeight={onLatestWeight} />
      : sub === "strength" ? <StrengthScreen />
        : sub === "body" ? <MeasurementsScreen profile={profile} />
          : sub === "photos" ? <PhotosScreen />
            : <ProgressScreen profile={profile} />;
    return <AppShell active="progress">{screen}</AppShell>;
  }
  if (section === "profile") {
    const sub = path.split("/")[2];
    // 64–66 are full screen (no tab bar)
    if (sub === "privacy" && path.split("/")[3] === "delete") return <DeleteAccountScreen onDeleted={logout} />;
    if (sub === "privacy" && path.split("/")[3] === "policy") return <PolicyScreen tab={new URLSearchParams(query).get("tab")} />;
    const screen = sub === "goal" ? <EditGoalScreen profile={profile} onProfile={setProfile} />
      : sub === "edit" ? <EditProfileScreen user={user} profile={profile} onUser={(u) => setUser((x) => ({ ...x, ...u }))} onProfile={setProfile} />
        : sub === "password" ? <ChangePasswordScreen />
          : sub === "achievements" ? <AchievementsScreen profile={profile} />
            : sub === "subscription" ? <SubscriptionScreen />
            : sub === "privacy" ? <PrivacyScreen />
              : <ProfileScreen user={user} profile={profile} />;
    return <AppShell active="profile">{screen}</AppShell>;
  }
  return <AppShell active="home"><Home user={user} profile={profile} onLogout={logout} /><NotificationPrompt /></AppShell>;
}
