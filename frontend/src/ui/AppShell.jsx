import home from "../assets/fig/nav-home.svg";
import plan from "../assets/fig/nav-plan.svg";
import coach from "../assets/fig/nav-coach.svg";
import progress from "../assets/fig/nav-progress.svg";
import profile from "../assets/fig/nav-profile.svg";
import { navigate } from "./router.js";
import "./shell.css";

const TABS = [
  { id: "home", label: "Home", icon: home, path: "/" },
  { id: "plan", label: "Plan", icon: plan, path: "/plan" },
  { id: "coach", label: "AI Coach", icon: coach, path: "/coach" },
  { id: "progress", label: "Progress", icon: progress, path: "/progress" },
  { id: "profile", label: "Profile", icon: profile, path: "/profile" },
];

// Signed-in layout: page content + the floating bottom navigation from the Figma screens.
export default function AppShell({ active, children, hideNav = false }) {
  return (
    <div className={`shell${hideNav ? " shell--focus" : ""}`}>
      <div className="shell__page">{children}</div>
      {!hideNav && <nav className="shell__nav" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.id} className={`shell__tab${active === t.id ? " on" : ""}`} onClick={() => navigate(t.path)}
            aria-current={active === t.id ? "page" : undefined}>
            <img src={t.icon} alt="" />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>}
    </div>
  );
}
