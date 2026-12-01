import { memo, useEffect, useRef } from "react";
import type { DashboardData, ANOVA, ContributionRow, ComparisonRow } from "../types";

interface HypothesisTestingPageProps {
  data: DashboardData;
}

type PlotlyGlobal = {
  newPlot: (el: HTMLElement, data: unknown[], layout: unknown, config?: unknown) => Promise<unknown>;
  purge: (el: HTMLElement) => void;
};

const formatPValue = (p: number | string): string => {
  if (typeof p === "number") {
    if (p < 0.001) return "< 0.001";
    return p.toFixed(3);
  }
  return p;
};

const PLOTLY_CONFIG = {
  responsive: true,
  displayModeBar: false,
  displaylogo: false,
};

// Per-element queue of in-flight newPlot jobs. A second mount on the same
// DOM node (dev StrictMode double-mount) must never interleave its plots
// with the previous generation's still-rendering ones — otherwise a
// mid-render purge leaves the div blank.
const inFlightPlots = new Map<HTMLElement, Promise<unknown>>();

const getPlotly = (): PlotlyGlobal | undefined =>
  (window as unknown as { Plotly?: PlotlyGlobal }).Plotly;

function chainPlot(el: HTMLElement, args: { data: unknown[]; layout: unknown }): void {
  const prev = inFlightPlots.get(el) ?? Promise.resolve();
  const next: Promise<unknown> = prev
    .then(() => {
      const P = getPlotly();
      if (!P) return;
      return P.newPlot(el, args.data, args.layout, PLOTLY_CONFIG);
    })
    .catch(() => undefined);
  inFlightPlots.set(el, next);
}

const HypothesisTestingPage: React.FC<HypothesisTestingPageProps> = memo(({ data }) => {
  const { anova, outlier, correlation, outlierContribution, outlierComparison } = data.analytics;

  const lossRateChartRef = useRef<HTMLDivElement>(null);
  const observedExpectedChartRef = useRef<HTMLDivElement>(null);
  const profitRankChartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el1 = lossRateChartRef.current;
    const el2 = observedExpectedChartRef.current;
    const el3 = profitRankChartRef.current;

    // Chart 1: Loss Rate by Transaction Group (100% stacked bar)
    const groups = ["High-Sales Outlier (n = 1,167)", "Other Transaction (n = 8,827)"];
    const lossRates = [22.19, 18.26];
    const noLossRates = [77.81, 81.74];
    const lossCounts = [259, 1612];
    const noLossCounts = [908, 7215];

    const data1 = [
      {
        type: "bar",
        x: groups,
        y: lossRates,
        marker: { color: "#DC2626" },
        name: "Loss (Profit < 0)",
        text: lossCounts.map((c, i) => `${lossRates[i].toFixed(2)}%\n(${c.toLocaleString()})`),
        textposition: "inside",
        textfont: { color: "white", size: 10, family: "sans-serif" },
        insidetextanchor: "middle",
      },
      {
        type: "bar",
        x: groups,
        y: noLossRates,
        marker: { color: "#2563EB", opacity: 0.85 },
        name: "No Loss (Profit >= 0)",
        text: noLossCounts.map((c, i) => `${noLossRates[i].toFixed(2)}%\n(${c.toLocaleString()})`),
        textposition: "inside",
        textfont: { color: "white", size: 10, family: "sans-serif" },
        insidetextanchor: "middle",
      },
    ];

    const layout1 = {
      barmode: "stack" as const,
      margin: { l: 60, r: 20, t: 60, b: 120 },
      title: { text: "Loss Rate by Transaction Group", font: { size: 17 } },
      yaxis: { range: [0, 105], title: { text: "Share of Transactions Within Group (%)" } },
      xaxis: { title: { text: "Group" } },
      template: "plotly_white",
      paper_bgcolor: "white",
      plot_bgcolor: "white",
      legend: { x: 1, y: -0.32, xanchor: "right", bordercolor: "#E9EEF5", borderwidth: 1, orientation: "h" },
    };

    // Chart 2: Observed vs Expected Losses (grouped bar)
    // Expected under independence: total_loss × group_n / total_n
    const totalLoss = 1871;
    const totalN = 9994;
    const expectedCounts = [totalLoss * 1167 / totalN, totalLoss * 8827 / totalN];

    const data2 = [
      {
        type: "bar",
        x: groups,
        y: lossCounts,
        marker: { color: "#DC2626" },
        name: "Observed Loss Count",
        text: lossCounts.map((c) => c.toLocaleString()),
        textposition: "outside" as const,
        textfont: { size: 10, family: "sans-serif", color: "#B91C1C" },
      },
      {
        type: "bar",
        x: groups,
        y: expectedCounts,
        marker: { color: "#94A3B8" },
        name: "Expected Under Independence (H₀)",
        text: expectedCounts.map((c) => c.toFixed(1)),
        textposition: "outside" as const,
        textfont: { size: 10, family: "sans-serif", color: "#475569" },
      },
    ];

    const layout2 = {
      barmode: "group" as const,
      margin: { l: 60, r: 20, t: 60, b: 70 },
      title: { text: `Observed vs. Expected Losses (χ² = ${outlier.chi2.toFixed(2)}, p = ${outlier.chi2_p.toFixed(4)})`, font: { size: 17 } },
      yaxis: { range: [0, 1950], title: { text: "Number of Loss-Making Transactions" } },
      xaxis: { title: { text: "Group" } },
      template: "plotly_white",
      paper_bgcolor: "white",
      plot_bgcolor: "white",
      legend: { x: 0, y: 0.98, bordercolor: "#E9EEF5", borderwidth: 1 },
    };

    // Chart 3: Average Profit Rank by Quantity Group
    // Values from notebook (Objective_3.ipynb) - raw dataset ~3,460 transactions
    const labels = ["1–2", "3–4", "5–6", "7–9", "10–14"];
    const bandMeanRanks = [1433, 1748, 1882, 2145, 2241];
    const overallAvgRank = 1731;

    const data3 = [
      {
        type: "scatter",
        x: labels,
        y: bandMeanRanks,
        mode: "lines+markers" as const,
        line: { width: 2, color: "#2563EB" },
        marker: { size: 8, color: "#2563EB" },
        showlegend: false,
      },
      {
        type: "scatter",
        x: labels,
        y: labels.map(() => overallAvgRank),
        mode: "lines" as const,
        line: { width: 1.5, color: "black", dash: "dash" as const, opacity: 0.7 },
        name: "Overall average rank (no association)",
      },
    ];

    const layout3 = {
      margin: { l: 70, r: 20, t: 60, b: 50 },
      title: { text: "Average Profit Rank by Quantity Group", font: { size: 17 } },
      yaxis: { title: { text: "Mean profit rank" }, showgrid: true, gridcolor: "#E9EEF5", range: [1380, 2300] },
      xaxis: { title: { text: "Quantity Group" }, showgrid: true, gridcolor: "#E9EEF5" },
      template: "plotly_white",
      paper_bgcolor: "white",
      plot_bgcolor: "white",
      legend: { x: 0.5, y: 1.08, xanchor: "center", orientation: "h" as const, bordercolor: "#E9EEF5", borderwidth: 1 },
    };

    const jobs: Array<() => void> = [];
    if (el1) jobs.push(() => chainPlot(el1, { data: data1, layout: layout1 }));
    if (el2) jobs.push(() => chainPlot(el2, { data: data2, layout: layout2 }));
    if (el3) jobs.push(() => chainPlot(el3, { data: data3, layout: layout3 }));
    if (jobs.length === 0) return;

    if (getPlotly()) {
      jobs.forEach((run) => run());
    } else {
      // Plotly CDN not loaded yet — keep retrying so the charts don't end
      // up as blank areas on the page.
      const t = window.setInterval(() => {
        if (!getPlotly()) return;
        window.clearInterval(t);
        jobs.forEach((run) => run());
      }, 150);
      return () => window.clearInterval(t);
    }

    return () => {
      // Defer purging until this generation's in-flight plot work settles,
      // so a mid-render chart is never torn down (the dev StrictMode replay
      // double-mounts this effect back-to-back on the same DOM nodes).
      for (const el of [el1, el2, el3]) {
        if (!el) continue;
        const mine = inFlightPlots.get(el);
        if (!mine) continue;
        mine.then(() => {
          if (inFlightPlots.get(el) === mine) inFlightPlots.delete(el);
          getPlotly()?.purge(el);
        });
      }
    };
  }, [outlier]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", padding: "16px 0" }} className="pages-hypo">
      {/* Objective 1 - Hypothesis 1: ANOVA */}
      <section className="card da-c8">
        <div className="card-head">
          <div>
            <div className="eyebrow">Objective 1 · Hypothesis 1</div>
            <h2>Does profit differ by factor?</h2>
          </div>
          <div className="hint">α = 0.05</div>
        </div>
        <p className="stat-note">
          Welch's one-way ANOVA tests whether average profit differs across groups.
          Only <b>Category</b> is statistically significant (p = 4.14e-11).
        </p>
        <table>
          <thead>
            <tr>
              <th>Factor</th>
              <th className="num">F</th>
              <th className="num" style={{ paddingRight: 24 }}>p</th>
              <th>Decision</th>
            </tr>
          </thead>
          <tbody>
            {anova.map((a: ANOVA) => (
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
        </p>
      </section>

      {/* Objective 2 - Hypothesis 2: Outlier Concentration */}
      <section className="card da-c8">
        <div className="card-head">
          <div>
            <div className="eyebrow">Objective 2 · Hypothesis 2</div>
            <h2>Outlier concentration</h2>
          </div>
        </div>
        <div className="stat-hero">
          <b>{outlier.out_rows_pct.toFixed(1)}%</b>
          <span>
            of transactions are outliers&nbsp;·&nbsp;{outlier.out_sales_pct.toFixed(1)}% of sales
          </span>
        </div>
        <p className="stat-note">
          Under the IQR (Tukey 1.5×) rule, 2,120 transactions (21.2%) dominate totals.
          Remove them and <b>sales fall 64%</b> while <b>profit rises 29%</b>.
        </p>

        {/* χ² Test Result */}
        <div className="kv" style={{ marginTop: "12px", borderTop: "1px solid #EDF2F8", paddingTop: "12px" }}>
          <span>χ² statistic</span>
          <b>{outlier.chi2.toFixed(2)} &nbsp;· p = {formatPValue(outlier.chi2_p)}</b>
        </div>

        {/* Outlier Contribution Table */}
        <h3 style={{ fontSize: "15px", fontWeight: 600, margin: "16px 0 8px", color: "#3C4F66" }}>Contribution to totals</h3>
        <table style={{ width: "100%", marginBottom: "16px" }}>
          <thead>
            <tr>
              <th>Item</th>
              <th className="num">Count</th>
              <th className="num">Sales %</th>
              <th className="num">Profit %</th>
            </tr>
          </thead>
          <tbody>
            {outlierContribution.map((row: ContributionRow, i: number) => (
              <tr key={i} style={{ borderTop: "1px solid #EDF2F8", marginTop: "4px", paddingTop: "4px" }}>
                <td>{row.type}</td>
                <td className="num">{row.count.toLocaleString()}</td>
                <td className="num">{row.salesPct.toFixed(2)}%</td>
                <td className="num">{row.profitPct.toFixed(2)}%</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Comparison table: with vs without outliers */}
        <h3 style={{ fontSize: "15px", fontWeight: 600, margin: "16px 0 8px", color: "#3C4F66" }}>With vs. Without Outliers</h3>
        <table style={{ width: "100%", marginBottom: "16px" }}>
          <thead>
            <tr>
              <th>Metric</th>
              <th className="num">With</th>
              <th className="num">Without</th>
              <th className="num">Δ%</th>
            </tr>
          </thead>
          <tbody>
            {outlierComparison.map((row: ComparisonRow, i: number) => (
              <tr key={i} style={{ borderTop: "1px solid #EDF2F8", marginTop: "4px", paddingTop: "4px" }}>
                <td>{row.metric}</td>
                <td className="num">{typeof row.withOutliers === "number" ? row.withOutliers.toLocaleString() : row.withOutliers}</td>
                <td className="num">{typeof row.withoutOutliers === "number" ? row.withoutOutliers.toLocaleString() : row.withoutOutliers}</td>
                <td className="num">{row.changePct > 0 ? "+" : ""}{row.changePct.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* χ² Charts: Loss Rate + Observed vs Expected */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          <div ref={lossRateChartRef} style={{ height: 370, width: "100%" }} />
          <div ref={observedExpectedChartRef} style={{ height: 370, width: "100%" }} />
        </div>
      </section>

      {/* Objective 3 - Hypothesis 3: Spearman Correlation */}
      <section className="card da-c8">
        <div className="card-head">
          <div>
            <div className="eyebrow">Objective 3 · Hypothesis 3</div>
            <h2>Quantity vs. profit</h2>
          </div>
        </div>
        <div className="stat-hero">
          <b>ρ = {correlation.rho.toFixed(3)}</b>
          <span>
            Spearman rank correlation<br/>p &lt; 0.001 &nbsp;·&nbsp; H₀ rejected
          </span>
        </div>
        <p className="stat-note">
          A <b>weak positive monotonic</b> association: larger orders tend to earn more,
          but quantity explains very little of the variation in profit.
        </p>

        {/* Correlation Interpretation */}
        <div style={{ marginTop: "12px", padding: "12px", background: "#F8FAFC", borderRadius: "10px" }}>
          <div style={{ fontSize: "15px", color: "#6E8097", marginBottom: "8px" }}>
            <b>Interpretation:</b> ρ = {correlation.rho} indicates {correlation.interpretation === "Weak positive association" ? "a weak positive monotonic relationship" : correlation.interpretation}.
          </div>
          <div style={{ fontSize: "15px", color: "#5A6B81" }}>
            The null hypothesis (no monotonic association) is rejected at α = 0.05.
            This suggests quantity has some relationship with profit, but the effect is small.
          </div>
        </div>

        {/* Average Profit Rank by Quantity Group */}
        <div ref={profitRankChartRef} style={{ height: 370, width: "100%", marginTop: "16px" }} />
      </section>

      {/* Summary of Conclusions */}
      <section className="card da-c8" style={{ background: "#F0FFF4", borderColor: "#C2E8D6" }}>
        <div className="card-head">
          <div>
            <div className="eyebrow">Conclusions Summary</div>
            <h2 style={{ color: "#065F46" }}>Key Findings</h2>
          </div>
        </div>
        <ul style={{ margin: 0, paddingLeft: "20px", color: "#065F46", lineHeight: 1.6 }}>
          <li><b>H₁ (ANOVA):</b> Fail to reject H₀ for Ship Mode, Segment, and Region (p &gt; 0.05). <b>Reject H₀ for Category</b> (F = 24.07, p &lt; 0.001) — average profit differs across product categories.</li>
          <li><b>H₂ (Chi-Square):</b> <b>Reject H₀</b> (χ² = 12.84, p = 0.0003 &lt; 0.05) — high-sales outlier status and loss-making status are not independent; they are associated.</li>
          <li><b>H₃ (Spearman):</b> <b>Reject H₀</b> (ρ = 0.248, p &lt; 0.001 &lt; 0.05) — a weak but significant monotonic association exists between order quantity and transaction profit.</li>
          <li><b>Outlier impact:</b> 21.2% of transactions are outliers, accounting for 22% of sales. Removing them increases average profit by 29% but reduces total sales by 10%.</li>
        </ul>
      </section>
    </div>
  );
});

HypothesisTestingPage.displayName = "HypothesisTestingPage";

export default HypothesisTestingPage;