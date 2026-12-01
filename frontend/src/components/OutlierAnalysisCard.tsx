import { memo, useEffect, useRef } from "react";

interface OutlierAnalysisCardProps {
  className?: string;
}

type PlotlyGlobal = {
  newPlot: (el: HTMLElement, data: unknown[], layout: unknown, config?: unknown) => Promise<unknown>;
  purge: (el: HTMLElement) => void;
};

const PLOTLY_CONFIG = { responsive: true, displayModeBar: false, displaylogo: false };

const OutlierAnalysisCard: React.FC<OutlierAnalysisCardProps> = memo(({ className = "" }) => {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;

    const draw = (P: PlotlyGlobal) => {
      // Static data matching notebook analysis
      const groups = ["High-Sales Outlier\n(n = 1,167)", "Other Transaction\n(n = 8,827)"];
      const lossRates = [22.19, 18.26];
      const noLossRates = [77.81, 81.74];

      const data = [
        {
          type: "bar",
          x: groups,
          y: lossRates,
          width: 0.5,
          marker: { color: "#DC2626", line: { color: "white", width: 1 } },
          name: "Loss (Profit < 0)",
          text: ["22.19%<br>(259)", "18.26%<br>(1,612)"],
          textposition: "inside",
          textfont: { color: "white", size: 11, family: "sans-serif" },
          insidetextanchor: "middle",
        },
        {
          type: "bar",
          x: groups,
          y: noLossRates,
          width: 0.5,
          marker: { color: "#4582ec", line: { color: "white", width: 1 } },
          name: "No Loss (Profit >= 0)",
          text: ["77.81%<br>(908)", "81.74%<br>(7,215)"],
          textposition: "inside",
          textfont: { color: "white", size: 11, family: "sans-serif" },
          insidetextanchor: "middle",
        },
      ];

      const layout = {
        barmode: "stack" as const,
        margin: { l: 50, r: 15, t: 45, b: 75 },
        title: { 
          text: "Loss Rate by Transaction Group", 
          font: { size: 12, family: "sans-serif" }, 
          y: 0.96,
          x: 0.5, 
          xanchor: "center" 
        },
        yaxis: { 
          range: [0, 100], 
          tickfont: { size: 10 }, 
          title: { text: "Share of Transactions Within Group (%)", font: { size: 10 } },
          gridcolor: "#f0f0f0"
        },
        xaxis: { 
          tickfont: { size: 10 }, 
          showgrid: false, 
          automargin: true 
        },
        template: "plotly_white",
        paper_bgcolor: "white",
        plot_bgcolor: "white",
        legend: { 
          x: 0.5, 
          y: -0.25, 
          xanchor: "center", 
          yanchor: "top", 
          orientation: "h", 
          font: { size: 10 },
          bgcolor: "rgba(255,255,255,0.8)",
          bordercolor: "#E9EEF5", 
          borderwidth: 1 
        },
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
  }, []);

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
        <div ref={chartRef} style={{ width: "100%", height: "100%", minHeight: "340px" }} />
      </div>
    </div>
  );
});

export default OutlierAnalysisCard;
