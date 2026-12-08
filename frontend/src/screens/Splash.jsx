import { useEffect, useRef } from "react";
import bg from "../assets/opt/splash-bg.webp";
import logo from "../assets/opt/logo-metallic.webp";
import glow from "../assets/fig/logo-glow.svg";
import "./splash.css";

// 01 Splash Screen. Shown on launch; `onDone` decides where to go next.
export default function Splash({ onDone, minMs = 1600 }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const id = setTimeout(() => done.current?.(), minMs);
    return () => clearTimeout(id);
  }, [minMs]);

  return (
    <main className="fg-screen splash" aria-label="FitGPT is loading">
      <img className="fg-layer" src={bg} alt="" />
      <div className="fg-layer splash__vignette" />
      <div className="splash__center">
        <img className="splash__glow" src={glow} alt="" />
        <img className="splash__logo" src={logo} alt="FITGPT — AI Fitness Intelligence" />
        <div className="splash__track" role="progressbar" aria-label="Loading"><div className="splash__fill" /></div>
        <p className="splash__status">Personalising your plan…</p>
      </div>
      <p className="splash__footer">POWERED BY AI  ·  v1.0</p>
    </main>
  );
}
