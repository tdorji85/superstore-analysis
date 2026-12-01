import type { ANOVA } from "../../types";

interface AnovaCardProps {
  anova: ANOVA[];
}

/** Welch's one-way ANOVA results (OBJ1.ipynb): profit differs by factor. */
const AnovaCard: React.FC<AnovaCardProps> = ({ anova }) => (
  <div className="card da-c8">
    <div className="card-head">
      <div>
        <div className="eyebrow">Objective 1 · Inference</div>
        <h2>Welch's ANOVA — does profit differ by factor?</h2>
      </div>
      <div className="hint">α = 0.05</div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Factor</th>
          <th className="num">F-statistic</th>
          <th className="num">p-value</th>
          <th>Decision</th>
        </tr>
      </thead>
      <tbody>
        {anova.map((a) => (
          <tr key={a.factor} className={a.sig ? "sig" : ""}>
            <td>{a.factor}</td>
            <td className="num">{a.f.toFixed(4)}</td>
            <td className="num">{a.p}</td>
            <td>
              <span className={`tag ${a.sig ? "yes" : "no"}`}>{a.decision}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
    <p className="anova-note">
      Only <b>Category</b> shows a significant profit difference (p = 4.14e-11 → reject H₀).
      Ship Mode (p = 0.936), Segment (p = 0.381), and Region (p = 0.097) do not separate profits at α = 0.05.
      The profit gap is driven by <b>what</b> is sold, not who, where, or how it ships.
    </p>
  </div>
);

export default AnovaCard;
