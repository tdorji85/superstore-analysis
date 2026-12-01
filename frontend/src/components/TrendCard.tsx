import { useEffect, useRef } from "react";
import type { YearlyData } from "../types";

interface TrendCardProps {
  yearly: YearlyData;
}

type PlotlyGlobal = {
  newPlot: (el: HTMLElement, data: unknown[], layout: unknown, config?: unknown) => Promise<unknown>;
  purge: (el: HTMLElement) => void;
};

const TrendCard: React.FC<TrendCardProps> = ({ yearly }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const Plotly = (window as unknown as { Plotly?: PlotlyGlobal }).Plotly;
    if (!Plotly) {
      // Plotly CDN not ready yet — retry shortly.
      const t = window.setTimeout(() => {
        const P = (window as unknown as { Plotly?: PlotlyGlobal }).Plotly;
        if (P && ref.current) draw(P, ref.current, yearly);
      }, 200);
      return () => window.clearTimeout(t);
    }
    draw(Plotly, el, yearly);
    return () => {
      Plotly.purge(el);
    };
  }, [yearly]);

  return (
    <div className="card s8">
      <div className="card-head">
        <div>
          <div className="eyebrow">Trend</div>
          <h2>Revenue &amp; profit, year by year</h2>
        </div>
        <div className="legend">
          <span><i style={{ background: "var(--blue)" }}></i>Sales</span>
          <span><i style={{ background: "var(--yellow)" }}></i>Profit</span>
        </div>
      </div>
      <div className="chart-wrap">
        <div ref={ref} style={{ height: "100%", width: "100%" }} />
      </div>
    </div>
  );
};

function draw(Plotly: PlotlyGlobal, el: HTMLElement, yearly: YearlyData) {
  const data = [
    {
      type: "scatter",
      mode: "lines",
      name: "Sales",
      x: yearly.years,
      y: yearly.sales,
      fill: "tozeroy",
      fillcolor: "rgba(0,113,206,0.12)",
      line: { color: "#0071CE", width: 2 },
      hovertemplate: "<b>%{x}</b><br>Sales: $%{y:,.0f}<extra></extra>",
    },
    {
      type: "scatter",
      mode: "lines",
      name: "Profit",
      x: yearly.years,
      y: yearly.profit,
      line: { color: "#E8A400", width: 2.5 },
      hovertemplate: "<b>%{x}</b><br>Profit: $%{y:,.0f}<extra></extra>",
    },
  ];

  const layout = {
    template: "plotly_white",
    paper_bgcolor: "white",
    plot_bgcolor: "white",
    legend: {
      font: { size: 10 },
      orientation: "h",
      yanchor: "bottom",
      y: 1.02,
      xanchor: "right",
      x: 1,
    },
    margin: { l: 50, r: 20, t: 10, b: 10 },
    xaxis: {
      type: "category",
      showgrid: true,
      gridcolor: "#E9EEF5",
      automargin: true,
      range: [-0.6, 3.6],
    },
    yaxis: {
      rangemode: "tozero",
      showgrid: true,
      gridcolor: "#E9EEF5",
      tickprefix: "$",
      automargin: true,
    },
    hovermode: "x unified",
    autosize: true,
  };

  Plotly.newPlot(el, data, layout, {
    responsive: true,
    displayModeBar: true,
    displaylogo: false,
  });
}

export default TrendCard;
