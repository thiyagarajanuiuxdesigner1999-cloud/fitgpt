import { useEffect, useState } from "react";
import logo from "../assets/opt/logo-small.webp";
import menu from "../assets/fig/icon-menu.svg";
import bell from "../assets/fig/icon-bell.svg";
import avatarRing from "../assets/fig/home-avatar-ring.svg";
import avatarPerson from "../assets/fig/home-avatar-person.svg";
import clock from "../assets/fig/icon-clock.svg";
import dumbbellSm from "../assets/fig/icon-dumbbell-sm.svg";
import play from "../assets/fig/icon-play.svg";
import apple from "../assets/fig/icon-apple.svg";
import shoe from "../assets/opt/home-shoe.webp";
import flame from "../assets/opt/home-flame.webp";
import target from "../assets/opt/home-target.webp";
import workoutImg from "../assets/opt/home-workout.webp";
import coachIcon from "../assets/opt/home-coach.webp";
import workoutsIcon from "../assets/opt/home-workouts.webp";
import nutritionIcon from "../assets/opt/home-nutrition.webp";
import progressIcon from "../assets/opt/home-progress.webp";
import { getMetrics, getNutritionDay, getPlans, getProgress } from "../api.js";
import { iso } from "../nutrition/util.js";
import { navigate } from "../ui/router.js";
import Menu from "./Menu.jsx";
import { LogoutSheet } from "./Settings.jsx";
import { EmptyHome } from "./Status.jsx";
import "./home.css";

const greeting = () => { const h = new Date().getHours(); return h < 12 ? "GOOD MORNING" : h < 17 ? "GOOD AFTERNOON" : "GOOD EVENING"; };
const fmt = (n) => (n == null ? "—" : Math.round(n).toLocaleString());

// 18 Home Dashboard. Shows only real data: targets from the profile, the latest saved plan and
// logged weights. Steps and calories burned appear once a device is connected (71).
export default function Home({ user, profile, onLogout }) {
  const [metrics, setMetrics] = useState(null);
  const [plan, setPlan] = useState(undefined);
  const [weights, setWeights] = useState(null);
  const [menu, setMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const [food, setFood] = useState(null);
  useEffect(() => { getNutritionDay(iso()).then(setFood).catch(() => {}); }, []);
  useEffect(() => {
    getMetrics(profile).then(setMetrics).catch(() => {});
  }, [profile]);
  useEffect(() => {
    getPlans().then((p) => setPlan(p[0] || null)).catch(() => setPlan(null));
    getProgress().then(setWeights).catch(() => setWeights([]));
  }, []);

  if (plan === null && weights && weights.length === 0) return <EmptyHome />; // 60
  const ws = weights || [];
  const firstName = (user.name || "").split(" ")[0];
  const day = plan?.plan?.days?.[0];
  const kcalPct = food ? Math.round((food.totals.kcal / food.targets.kcal) * 100) : 0;
  const loggedToday = ws.some((w) => w.day === new Date().toLocaleDateString("en-CA"));
  const setupDone = [Boolean(profile?.goal), Boolean(plan), ws.length > 0];
  const dailyGoal = Math.round((setupDone.filter(Boolean).length / setupDone.length) * 100);

  return (
    <main className="fg-screen home">
      <header className="fg-header home__header">
        <button className="home__icon" aria-label="Menu" onClick={() => setMenu(true)}><img src={menu} alt="" /></button>
        <img className="fg-logo" src={logo} alt="FITGPT" />
        <button className="home__icon" aria-label="Notifications" onClick={() => navigate("/notifications")}><img src={bell} alt="" /></button>
      </header>

      <section className="home__hero">
        <div>
          <p className="home__eyebrow">{greeting()}</p>
          <h1>Welcome back{firstName ? `, ${firstName}` : ""}!</h1>
          <p className="home__muted">Ready to make today stronger?</p>
        </div>
        <button className="home__avatar" aria-label="Profile" onClick={() => navigate("/profile")}>
          <img src={avatarRing} alt="" /><img className="home__avatar-person" src={avatarPerson} alt="" />
        </button>
      </section>

      <h2 className="home__title">TODAY'S ACTIVITY</h2>
      <p className="home__muted home__sub">Track your daily fitness performance.</p>
      <section className="home__card home__stats">
        <Stat img={shoe} cls="shoe" value="—" label="Steps" pct={0} />
        <Stat img={flame} cls="flame" value={metrics ? `${fmt(metrics.tdee)}` : "—"} unit="kcal" label="Daily burn (est.)" pct={0} />
        <Stat img={target} cls="target" value={`${dailyGoal}%`} label="Getting started" pct={dailyGoal} />
      </section>

      <button className="home__card home__wod" onClick={() => navigate("/plan")}>
        <img className="home__wod-img" src={workoutImg} alt="" />
        <span className="home__wod-text">
          <small>WORKOUT OF THE DAY</small>
          <strong>{plan === undefined ? "Loading…" : day ? day.focus || day.day : "Create your plan"}</strong>
          <em>{day ? day.exercises.slice(0, 3).map((e) => e.name).join(" · ") : "AI builds it from your goal and equipment"}</em>
          <span className="home__meta">
            <img src={clock} alt="" />{profile?.session_minutes || 45} min
            <img src={dumbbellSm} alt="" />{profile?.experience ? profile.experience[0].toUpperCase() + profile.experience.slice(1) : "Moderate"}
          </span>
        </span>
        <img className="home__play" src={play} alt="" />
      </button>

      <button className="home__card home__nutrition" onClick={() => navigate("/nutrition")}>
        <span className="home__label">NUTRITION TODAY</span>
        <img className="home__apple" src={apple} alt="" />
        <strong className="home__kcal">{fmt(Math.round(food?.totals.kcal || 0))}</strong>
        <span className="home__muted">of {food ? fmt(food.targets.kcal) : metrics ? fmt(metrics.target_calories) : "—"} kcal</span>
        <span className="home__pct">{kcalPct}% completed</span>
        <span className="home__bar"><i style={{ width: `${Math.min(100, kcalPct)}%` }} /></span>
        <span className="home__macros">
          <span><small>PROTEIN</small><b>{Math.round(food?.totals.protein_g || 0)} / {food ? `${food.targets.protein_g}g` : metrics ? `${metrics.protein_g}g` : "—"}</b></span>
          <span><small>WATER</small><b>{food ? `${(food.water_ml / 1000).toFixed(1)} / ${(food.targets.water_ml / 1000).toFixed(1)} L` : metrics ? `${metrics.water_l} L` : "—"}</b></span>
          <span><small>WEIGHT</small><b>{ws.length ? `${ws[ws.length - 1].weight_kg} kg` : `${profile?.weight_kg ?? "—"} kg`}</b></span>
        </span>
        {food && !food.meals.length && <span className="home__hint">Tap to log your first meal today — by photo or search.</span>}
      </button>

      <section className="home__card home__quick">
        <span className="home__label">QUICK ACCESS</span>
        <div className="home__grid">
          <Quick img={coachIcon} title="AI Coach" sub="fitness assistant" to="/coach" />
          <Quick img={workoutsIcon} title="Workouts" sub="Training plans" to="/plan" />
          <Quick img={nutritionIcon} title="Nutrition" sub="Meals & calories" to="/nutrition" />
          <Quick img={progressIcon} title="Progress" sub="Your achievements" to="/progress" />
        </div>
      </section>
      <Menu open={menu} onClose={() => setMenu(false)} user={user} profile={profile} weights={ws} active="/" onLogout={() => setConfirm(true)} />
      {confirm && <LogoutSheet onCancel={() => setConfirm(false)} onConfirm={onLogout} />}
    </main>
  );
}

function Stat({ img, cls, value, unit, label, pct }) {
  return (
    <div className="home__stat">
      <div className="home__statrow"><img className={`home__staticon home__staticon--${cls}`} src={img} alt="" /><strong>{value}{unit && <small> {unit}</small>}</strong></div>
      <span>{label}</span>
      <span className="home__bar home__bar--sm"><i style={{ width: `${pct}%` }} /></span>
    </div>
  );
}

function Quick({ img, title, sub, to }) {
  return (
    <button className="home__tile" onClick={() => navigate(to)}>
      <img src={img} alt="" />
      <span><strong>{title}</strong><small>{sub}</small></span>
    </button>
  );
}
