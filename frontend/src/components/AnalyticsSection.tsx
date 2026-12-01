import type { Analytics, CategoryData } from "../types";

interface AnalyticsSectionProps {
  analytics: Analytics;
  category: CategoryData;
}

const AnovaCard: React.FC<{ analytics: Analytics; category: CategoryData }> = ({ analytics, category }) => {
  const perRow = category.profit_per_row || {};
  const tech = Math.round(perRow["Technology"] ?? 0);
  const furn = Math.round(perRow["Furniture"] ?? 0);

  return (
    <div className="card s4">
      <div className="card-head">
        <div>
          <div className="eyebrow">Objective 1 · Hypothesis 1</div>
          <h2>Does profit differ by group?</h2>
        </div>
      </div>
      <p className="stat-note">
        Welch's one-way ANOVA, α = 0.05. Only <b>Category</b> is significant — Technology earns the most per row (
        <b>${tech}</b> vs ${furn} for Furniture).
      </p>
      <table>
        <thead>
          <tr>
            <th>Factor</th>
            <th className="num">F</th>
            <th className="num">p</th>
            <th>Decision</th>
          </tr>
        </thead>
        <tbody>
          {analytics.anova.map((a) => (
            <tr className={a.sig ? "sig" : ""} key={a.factor}>
              <td>{a.factor}</td>
              <td className="num">{a.f.toFixed(2)}</td>
              <td className="num">{a.p}</td>
              <td>
                <span className={`tag ${a.sig ? "yes" : "no"}`}>{a.decision}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const OutlierCard: React.FC<{ analytics: Analytics }> = ({ analytics }) => {
  const o = analytics.outlier;
  return (
    <div className="card s4">
      <div className="card-head">
        <div>
          <div className="eyebrow">Objective 2 · Hypothesis 2</div>
          <h2>Outlier concentration</h2>
        </div>
      </div>
      <div className="stat-hero">
        <b>{o.out_sales_pct.toFixed(1)}%</b>
        <span>
          of total sales comes from
          <br />
          {o.out_rows_pct.toFixed(1)}% of transactions
        </span>
      </div>
      <p className="stat-note">
        Under the IQR (Tukey 1.5×) rule, a small set of unusual rows dominates the totals. Remove them and sales fall{" "}
        {Math.round(o.out_sales_pct)}%.
      </p>
      <div className="kv">
        <span>Share of transactions</span>
        <b>{o.out_rows_pct.toFixed(1)}%</b>
        <span>Share of sales</span>
        <b>{o.out_sales_pct.toFixed(1)}%</b>
        <span>Share of profit</span>
        <b>{o.out_profit_pct.toFixed(1)}%</b>
        <span>χ² (outlier vs loss)</span>
        <b>
          {o.chi2.toFixed(2)} &nbsp;·&nbsp; p = {o.chi2_p.toFixed(4)}
        </b>
      </div>
    </div>
  );
};

const QBand: React.FC<{ analytics: Analytics }> = ({ analytics }) => {
  const q = analytics.qband;
  const maxMedian = Math.max(...q.median, 1);
  const scale = 61 / maxMedian;
  const BASELINE = 88;
  const starts = [33.1, 126.7, 220.3, 313.9, 407.5];
  const W = 39.3;

  return (
    <div className="chart-wrap">
      <svg viewBox="0 0 480 112" preserveAspectRatio="none" role="img" aria-label="Median profit by quantity band">
        <line x1="6" y1={BASELINE} x2="474" y2={BASELINE} stroke="#C9D5E4" />
        {q.labels.map((label, i) => {
          const h = q.median[i] * scale;
          const y = BASELINE - h;
          const cx = starts[i] + W / 2;
          return (
            <g key={label}>
              <rect x={starts[i].toFixed(1)} y={y.toFixed(1)} width={W} height={h.toFixed(1)} rx="2.5" fill="#0071CE">
                <title>{`Qty ${label}\nMedian profit $${Math.round(q.median[i])}\n${q.n[i].toLocaleString()} transactions`}</title>
              </rect>
              <text x={cx.toFixed(1)} y={(y - 4).toFixed(1)} textAnchor="middle" className="val-sm">
                {Math.round(q.median[i])}
              </text>
              <text x={cx.toFixed(1)} y="105" textAnchor="middle" className="ax">
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const CorrelationCard: React.FC<{ analytics: Analytics }> = ({ analytics }) => {
  return (
    <div className="card s4">
      <div className="card-head">
        <div>
          <div className="eyebrow">Objective 3 · Hypothesis 3</div>
          <h2>Quantity vs. profit</h2>
        </div>
      </div>
      <div className="stat-hero">
        <b>ρ = {analytics.correlation.rho.toFixed(3)}</b>
        <span>
          Spearman rank correlation
          <br />p &lt; 0.001 &nbsp;·&nbsp; H0 rejected
        </span>
      </div>
      <p className="stat-note">
        A <b>weak positive monotonic</b> association: bigger orders tend to earn more, but quantity explains very little
        of the variation.
      </p>
      <QBand analytics={analytics} />
    </div>
  );
};

const AnalyticsSection: React.FC<AnalyticsSectionProps> = ({ analytics, category }) => {
  return (
    <section className="row row3">
      <AnovaCard analytics={analytics} category={category} />
      <OutlierCard analytics={analytics} />
      <CorrelationCard analytics={analytics} />
    </section>
  );
};

export default AnalyticsSection;
