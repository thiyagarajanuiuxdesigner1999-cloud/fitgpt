export default function PlanView({ plan }) {
  return (
    <div className="plan">
      {plan.days.map((d) => (
        <div key={d.day} className="day">
          <h3>{d.day} · {d.focus}</h3>
          <table>
            <thead><tr><th>Exercise</th><th>Sets</th><th>Reps</th><th>Rest</th></tr></thead>
            <tbody>
              {d.exercises.map((ex, i) => (
                <tr key={`${ex.name}-${i}`}><td>{ex.name}</td><td>{ex.sets}</td><td>{ex.reps}</td><td>{ex.rest_seconds}s</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {plan.tips?.length > 0 && <ul className="tips">{plan.tips.map((t) => <li key={t}>{t}</li>)}</ul>}
    </div>
  );
}
