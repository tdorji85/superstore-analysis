import { memo, useEffect, useRef } from "react";
import type { LossAnalysisData } from "../types";

interface OutlierAnalysisCardProps {
  className?: string;
  lossData?: LossAnalysisData;
}

type PlotlyGlobal = {
  newPlot: (el: HTMLElement, data: unknown[], layout: unknown, config?: unknown) => Promise<unknown>;
  purge: (el: HTMLElement) => void;
};

const PLOTLY_CONFIG = { responsive: true, displayModeBar: false, displaylogo: false };

const OutlierAnalysisCard: React.FC<OutlierAnalysisCardProps> = memo(({ className = "", lossData }) => {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;

    const draw = (P: PlotlyGlobal) => {
      // Use dynamic data if provided, otherwise use defaults
      const groups = lossData?.groups ?? ["Outlier (n=1,167)", "Other (n=8,827)"];
      const lossRates = lossData?.lossRates ?? [22.19, 18.26];
      const noLossRates = lossData?.noLossRates ?? [77.81, 81.74];
      const lossCounts = lossData?.lossCounts ?? [259, 1612];
      const noLossCounts = lossData?.noLossCounts ?? [908, 7215];

      const data = [
        {
          type: "bar",
          x: groups,
          y: lossRates,
          width: [0.5],
          marker: { color: "#DC2626" },
          name: "Loss",
          text: lossCounts.map((c, i) => `${lossRates[i].toFixed(1)}% (${c})`),
          textposition: "inside",
          textfont: { color: "white", size: 9, family: "sans-serif" },
          insidetextanchor: "middle",
        },
        {
          type: "bar",
          x: groups,
          y: noLossRates,
          width: [0.5],
          marker: { color: "#2563EB", opacity: 0.85 },
          name: "No Loss",
          text: noLossCounts.map((c, i) => `${noLossRates[i].toFixed(1)}% (${c})`),
          textposition: "inside",
          textfont: { color: "white", size: 9, family: "sans-serif" },
          insidetextanchor: "middle",
        },
      ];

      const layout = {
        barmode: "stack" as const,
        margin: { l: 35, r: 10, t: 30, b: 30 },
        title: { text: "Loss Rate by Transaction Group", font: { size: 11, family: "sans-serif" }, pad: 4 },
        yaxis: { range: [0, 105], tickfont: { size: 8 }, title: { text: "%", font: { size: 8 } } },
        xaxis: { tickfont: { size: 8 }, showgrid: false },
        template: "plotly_white",
        paper_bgcolor: "white",
        plot_bgcolor: "white",
        legend: { x: 0.5, y: 1.0, xanchor: "center", yanchor: "top", orientation: "h", font: { size: 8 }, bordercolor: "#E9EEF5", borderwidth: 1 },
      };

      P.newPlot(el, data, layout, PLOTLY_CONFIG);
    };

    const P = (window as unknown as { Plotly?: PlotlyGlobal }).Plotly;
    if (P) {
      draw(P);
    } else {
      let attempts = 0;
      const t = window.setInterval(() => {
        attempts++;
        const nextP = (window as unknown as { Plotly?: PlotlyGlobal }).Plotly;
        if (nextP) {
          window.clearInterval(t);
          draw(nextP);
        } else if (attempts > 20) {
          window.clearInterval(t);
        }
      }, 100);
      return () => window.clearInterval(t);
    }

    return () => {
      const P = (window as unknown as { Plotly?: PlotlyGlobal }).Plotly;
      if (P) P.purge(el);
    };
  }, [lossData]);

  const chi2 = 12.84;
  const pVal = 0.0003;

  return (
    <div className={`card s4 ${className}`}>
      <div className="card-head">
        <div>
          <span className="eyebrow">Loss Analysis</span>
          <h3 style={{ fontSize: "13px", margin: "2px 0 0" }}>
            χ² = {chi2.toFixed(2)}
            <span style={{ fontSize: "9px", fontWeight: "normal", opacity: 0.7, marginLeft: "4px" }}>p = {pVal.toFixed(4)}</span>
          </h3>
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0 }}>
        <div ref={chartRef} style={{ width: "100%", height: "100%", minHeight: "160px" }} />
      </div>
    </div>
  );
});

export default OutlierAnalysisCard;
