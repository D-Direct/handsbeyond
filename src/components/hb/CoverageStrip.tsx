import { coverageAreas } from "@/data/coverage";

/** "Where we work" strip: areas we cover (or are launching in first). */
export function CoverageStrip() {
  const anyLive = coverageAreas.some((a) => a.status === "live");
  return (
    <section id="coverage" className="coverage">
      <div className="container coverage-inner">
        <div className="coverage-text">
          <div className="eyebrow">Where we work</div>
          <h2>{anyLive ? "Help available in these areas." : "Starting in a few major cities."}</h2>
          <p className="muted">More areas open as our local agent network grows.</p>
        </div>
        <div className="coverage-areas">
          <ul className="coverage-list">
            {coverageAreas.map((a) => (
              <li key={a.name} className={`coverage-tag ${a.status}`}>
                <span className="dot" aria-hidden="true" />
                {a.name}
                <span className="sr-only">{a.status === "live" ? " (agents available)" : " (launching soon)"}</span>
              </li>
            ))}
          </ul>
          <div className="coverage-legend">
            {anyLive && (
              <span>
                <span className="dot live" aria-hidden="true" /> Agents available
              </span>
            )}
            <span>
              <span className="dot soon" aria-hidden="true" /> Launching soon
            </span>
            <a href="#request">Not listed? Tell us your town →</a>
          </div>
        </div>
      </div>
    </section>
  );
}
