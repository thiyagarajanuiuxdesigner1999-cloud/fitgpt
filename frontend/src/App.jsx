import { useEffect, useRef, useState } from "react";
import { getHealth, getToken, me, saveProfile, setToken, setUnauthorizedHandler } from "./api.js";
import Splash from "./screens/Splash.jsx";
import Intro from "./screens/Intro.jsx";
import Login from "./screens/Login.jsx";
import SignUp from "./screens/SignUp.jsx";
import Welcome from "./screens/Welcome.jsx";
import { BodyScreen, DEFAULT_DRAFT, GoalScreen, TrainingScreen } from "./screens/Setup.jsx";
import { navigate, useRoute } from "./ui/router.js";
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

  return (
    <div className="app">
      <header>
        <h1>💪 FitGPT</h1>
        <div className="who">
          {badge}
          <span>Hi, {user.name}</span>
        </div>
      </header>

      <ProfileForm profile={profile} onChange={setProfile} />

      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t} className={t === tab ? "active" : ""} onClick={() => setTab(t)}>{t}</button>
        ))}
      </nav>

      <main>
        {tab === "Coach" && <Chat profile={profile} />}
        {tab === "Workout Plan" && <PlanGenerator profile={profile} />}
        {tab === "My Plans" && <MyPlans />}
        {tab === "Progress" && <Progress profile={profile} onLatestWeight={(w) => setProfile((p) => ({ ...p, weight_kg: w }))} />}
        {tab === "Calculator" && <Calculator profile={profile} />}
        {tab === "Account" && <Account user={user} onLogout={logout} onDeleted={() => { logout(); setTab("Coach"); }} />}
      </main>

      <footer>FitGPT gives general fitness guidance, not medical advice.</footer>
    </div>
  );
}
