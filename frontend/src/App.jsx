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
import { CoachChat, CoachHome } from "./screens/Coach.jsx";
import Notifications from "./screens/Notifications.jsx";
import Settings from "./screens/Settings.jsx";
import { ExerciseScreen, PlanScreen, SessionScreen, WorkoutRunner } from "./workouts/Workouts.jsx";
import { CameraScreen, CustomFoodScreen, FoodSearchScreen, MealDraftScreen, MealSavedScreen, NutritionScreen, PlannedMealScreen, PortionScreen, TargetsScreen, WaterScreen } from "./nutrition/Nutrition.jsx";
import { CalendarScreen, EditPlanScreen, HistoryScreen, LibraryScreen, PastWorkoutScreen, WorkoutSettingsScreen } from "./workouts/Manage.jsx";
import ProfileForm from "./components/ProfileForm.jsx";
import Chat from "./components/Chat.jsx";
import PlanGenerator from "./components/PlanGenerator.jsx";
import MyPlans from "./components/MyPlans.jsx";
import Calculator from "./components/Calculator.jsx";
import Progress from "./components/Progress.jsx";
import Account from "./components/Account.jsx";

const DEFAULT_PROFILE = {
  age: 25, sex: "male", height_cm: 170, weight_kg: 70, activity: "moderate", goal: "maintain",
};
const TABS = ["Coach", "Workout Plan", "My Plans", "Progress", "Calculator", "Account"];
const isValid = (p) => p.age >= 16 && p.age <= 100 && p.height_cm >= 100 && p.height_cm <= 250
  && p.weight_kg >= 30 && p.weight_kg <= 300;

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));
  const [tab, setTab] = useState("Coach");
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

  const badge = (
    <span className={`badge ${health?.status === "ok" ? "ok" : "bad"}`}>
      {!health ? "Connecting…" : health.status !== "ok" ? "Backend offline"
        : health.mode === "openai" ? `Live · ${health.model}` : "Demo mode"}
    </span>
  );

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
        navigate("/", { replace: true });
      }} />;
    }
    return <GoalScreen draft={draft} setDraft={setDraft} />;
  }

  // Signed in: new FITGPT shell. Home is the new 18 design; the other tabs reuse the
  // existing working screens until their Figma versions (21+, 38+, 50+, 55+) are built.
  const [path, query = ""] = route.split("?");
  const section = path.split("/")[1] || "home";
  if (section === "coach") {
    const q = new URLSearchParams(query).get("q") || "";
    return (
      <AppShell active="coach">
        {path === "/coach/chat" ? <CoachChat profile={profile} initial={q} /> : <CoachHome />}
      </AppShell>
    );
  }
  if (section === "home" || route === "/") {
    return <AppShell active="home"><Home user={user} profile={profile} onLogout={logout} /></AppShell>;
  }
  if (section === "notifications") {
    return <AppShell active="home"><Notifications profile={profile} /></AppShell>;
  }
  if (section === "plan") {
    const parts = path.split("/"); // /plan, /plan/day/N, /plan/day/N/go, /plan/ex/D/E
    const qp = new URLSearchParams(query);
    const swap = qp.get("swap");
    const screen = parts[2] === "day" && parts[4] === "go" ? <WorkoutRunner dayIndex={Number(parts[3])} profile={profile} />
      : parts[2] === "day" ? <SessionScreen dayIndex={Number(parts[3])} profile={profile} />
        : parts[2] === "ex" ? <ExerciseScreen dayIndex={Number(parts[3])} exIndex={Number(parts[4])} />
          : parts[2] === "calendar" ? <CalendarScreen />
            : parts[2] === "edit" ? <EditPlanScreen />
              : parts[2] === "library" ? <LibraryScreen swap={swap == null ? null : Number(swap)} />
                : parts[2] === "settings" ? <WorkoutSettingsScreen />
                  : parts[2] === "history" && parts[3] ? <PastWorkoutScreen key={parts[3]} id={Number(parts[3])} profile={profile} />
                    : parts[2] === "history" ? <HistoryScreen />
                      : <PlanScreen key={query} profile={profile} rebuild={qp.get("rebuild") === "1"} />;
    return <AppShell active="plan" hideNav={parts[4] === "go"}>{screen}</AppShell>;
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
    return <AppShell active="profile"><Settings onLogout={logout} /></AppShell>;
  }
  return (
    <AppShell active={section}>
      <div className="app legacy">
        {section === "progress" && (<>
          <Progress profile={profile} onLatestWeight={(w) => setProfile((p) => ({ ...p, weight_kg: w }))} />
          <Calculator profile={profile} />
        </>)}
        {section === "profile" && (<>
          <button className="legacy__settings" onClick={() => navigate("/settings")}>Settings ›</button>
          <ProfileForm profile={profile} onChange={setProfile} />
          <Account user={user} onLogout={logout} onDeleted={() => { logout(); navigate("/", { replace: true }); }} />
        </>)}
        <footer>FitGPT gives general fitness guidance, not medical advice.</footer>
      </div>
    </AppShell>
  );
}
