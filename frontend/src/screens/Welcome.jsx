import aiImg from "../assets/opt/onboard-ai.webp";
import nutritionImg from "../assets/opt/onboard-nutrition.webp";
import anatomyImg from "../assets/opt/onboard-anatomy.webp";
import iconBack from "../assets/fig/icon-back.svg";
import arrow from "../assets/fig/icon-arrow-right.svg";
import { goBack, navigate } from "../ui/router.js";
import "./welcome.css";

// 03 Personalised fitness with AI · 04 Smarter nutrition · 05 Anatomy
const SLIDES = [
  { img: aiImg, cls: "ai", eyebrow: "AI COACH", title: ["Personalised", "Fitness ", "with AI"],
    body: "Get workout, diet and progress plans built around your body and goals." },
  { img: nutritionImg, cls: "nutrition", eyebrow: "NUTRITION AI", title: ["Smarter", "", "Nutrition"],
    body: "Scan your meals, track macros and get instant nutrition insights." },
  { img: anatomyImg, cls: "anatomy", eyebrow: "MUSCLE LAB", title: ["Learn &", "", "Build Knowledge"],
    body: "Explore every muscle, the exercises that train it and the right technique." },
];

export default function Welcome({ step }) {
  const i = Math.min(Math.max(step - 1, 0), SLIDES.length - 1);
  const s = SLIDES[i];
  const last = i === SLIDES.length - 1;
  const next = () => navigate(last ? "/signup" : `/welcome/${i + 2}`);

  return (
    <main className={`fg-screen welcome welcome--${s.cls}`}>
      <img className="welcome__img" src={s.img} alt="" />
      <div className="welcome__fade" />
      <header className="welcome__top">
        <button className="fg-back welcome__back" onClick={() => goBack("/intro")} aria-label="Back"><img src={iconBack} alt="" width="24" height="24" /></button>
        <button className="welcome__skip" onClick={() => navigate("/signup")}>Skip</button>
      </header>

      <section className="fg-content welcome__text">
        <p className="welcome__eyebrow">{s.eyebrow}</p>
        <h1 className="welcome__title">
          {s.title[0]}<br />{s.title[1]}<span>{s.title[2]}</span>
        </h1>
        <p className="welcome__body">{s.body}</p>
        <div className="welcome__bar">
          <div className="welcome__dots" aria-label={`Step ${i + 2} of 4`}>
            {[0, 1, 2, 3].map((d) => <i key={d} className={d === i + 1 ? "on" : ""} />)}
          </div>
          <button className={`fg-btn fg-btn--primary welcome__next${last ? " welcome__next--wide" : ""}`} onClick={next}>
            {last ? "Get Started" : "Next"} <img src={arrow} alt="" />
          </button>
        </div>
      </section>
    </main>
  );
}
