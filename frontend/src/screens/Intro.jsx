import backdrop from "../assets/opt/intro-backdrop.webp";
import model from "../assets/opt/intro-model.webp";
import logo from "../assets/opt/logo-metallic.webp";
import glowR from "../assets/fig/intro-glow-r.svg";
import glowL from "../assets/fig/intro-glow-l.svg";
import dumbbell from "../assets/fig/icon-dumbbell.svg";
import apple from "../assets/fig/icon-apple.svg";
import chart from "../assets/fig/icon-chart.svg";
import arrow from "../assets/fig/icon-arrow-right.svg";
import { navigate } from "../ui/router.js";
import "./intro.css";

const FEATURES = [
  { icon: dumbbell, label: "Train Smarter" },
  { icon: apple, label: "Eat Better" },
  { icon: chart, label: "Track Progress" },
];

// 02 Introduction
export default function Intro() {
  return (
    <main className="fg-screen intro">
      <img className="intro__backdrop" src={backdrop} alt="" />
      <img className="intro__model" src={model} alt="" />
      <div className="intro__fade" />
      <img className="intro__glow intro__glow--r" src={glowR} alt="" />
      <img className="intro__glow intro__glow--l" src={glowL} alt="" />

      <div className="fg-content intro__content">
        <img className="intro__logo" src={logo} alt="FITGPT — AI Fitness Intelligence" />
        <h1 className="intro__headline">
          YOUR BODY.<br />YOUR DATA.<br /><span>YOUR EVOLUTION.</span>
        </h1>
        <ul className="intro__chips">
          {FEATURES.map((f) => (
            <li key={f.label}><img src={f.icon} alt="" /><span>{f.label}</span></li>
          ))}
        </ul>
        <div className="intro__dots" aria-hidden="true"><i className="on" /><i /><i /><i /></div>
        <button className="fg-btn fg-btn--primary intro__cta" onClick={() => navigate("/welcome/1")}>
          GET STARTED <img src={arrow} alt="" />
        </button>
        <p className="intro__signin">
          Already have an account? <button className="fg-link" onClick={() => navigate("/login")}>Sign in</button>
        </p>
      </div>
    </main>
  );
}
