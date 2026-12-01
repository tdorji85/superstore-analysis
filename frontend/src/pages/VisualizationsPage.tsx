import { useEffect, useRef } from "react";
import type { DashboardData } from "../types";

interface VisualizationsPageProps {
  data: DashboardData;
}

type PlotlyGlobal = {
  newPlot: (el: HTMLElement, data: unknown[], layout: unknown, config?: unknown) => Promise<unknown>;
  purge: (el: HTMLElement) => void;
};

const PRIMARY = "#0071CE";

const VisualizationsPage: React.FC<VisualizationsPageProps> = ({ data }) => {
  const analytics = data.analytics;

  // Chart refs
  const shipModeRef = useRef<HTMLDivElement>(null);
  const segmentRef = useRef<HTMLDivElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const categoryRef = useRef<HTMLDivElement>(null);
  const subcategoryRef = useRef<HTMLDivElement>(null);
  const outlierImpactRef = useRef<HTMLDivElement>(null);
  const outlierDivergingRef = useRef<HTMLDivElement>(null);
  const discountPointRef = useRef<HTMLDivElement>(null);
  const qtyMedianRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const P = (window as unknown as { Plotly?: PlotlyGlobal }).Plotly;
    if (!P) {
      const t = window.setTimeout(() => {
        const nextP = (window as unknown as { Plotly?: PlotlyGlobal }).Plotly;
        if (nextP) {
          drawAllCharts(nextP);
        }
      }, 100);
      return () => window.clearTimeout(t);
    }
    drawAllCharts(P);
    return () => {
      P.purge(shipModeRef.current!);
      P.purge(segmentRef.current!);
      P.purge(regionRef.current!);
      P.purge(categoryRef.current!);
      P.purge(subcategoryRef.current!);
      P.purge(outlierImpactRef.current!);
      P.purge(outlierDivergingRef.current!);
      P.purge(discountPointRef.current!);
      P.purge(qtyMedianRef.current!);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const drawAllCharts = (Plotly: PlotlyGlobal) => {
    drawShipModeChart(Plotly);
    drawSegmentChart(Plotly);
    drawRegionChart(Plotly);
    drawCategoryChart(Plotly);
    drawSubcategoryChart(Plotly);
    drawDiscountPointChart(Plotly);
    drawOutlierImpactChart(Plotly);
    drawOutlierDivergingChart(Plotly);
    drawQtyMedianChart(Plotly);
  };

  // OBJ1: Ship Mode - Average Profit by Ship Mode
  const drawShipModeChart = (Plotly: PlotlyGlobal, el = shipModeRef.current) => {
    if (!el) return;
    const labels = ["Standard", "Second", "First", "Same Day"];
    const layout = {
      title: { text: "Average Profit by Shipping Mode" },
      template: "plotly_white",
      paper_bgcolor: "white",
      plot_bgcolor: "white",
      margin: { l: 60, r: 20, t: 50, b: 60 },
      xaxis: {
        showgrid: true,
        gridcolor: "#E9EEF5",
        showticklabels: true,
        tickfont: { size: 11 },
        tickmargin: 8,
      },
      yaxis: { title: { text: "Avg Profit ($)" }, rangemode: "tozero", showgrid: true, gridcolor: "#E9EEF5" },
      annotations: [
        {
          text: "Ship Mode",
          xref: "x",
          yref: "paper",
          x: 0.5,
          y: -0.18,
          showarrow: false,
          font: { size: 12, color: "#5A6B81" },
        },
      ],
    };
    const chartData = [
      {
        x: labels,
        y: analytics.factorProfit.shipMode.map(s => s.meanProfit),
        type: "bar",
        marker: { color: PRIMARY },
        hovertemplate: "<b>%{x}</b><br>Profit: $%{y:,.2f}<extra></extra>",
      },
    ];
    Plotly.newPlot(el, chartData, layout, { responsive: true, displaylogo: false, displayModeBar: false });
  };

  const drawSegmentChart = (Plotly: PlotlyGlobal, el = segmentRef.current) => {
    if (!el) return;
    const { labels, meanProfit, colors } = analytics.profitBySegment;
    const layout = {
      title: { text: "Average Profit by Customer Segment" },
      template: "plotly_white",
      paper_bgcolor: "white",
      plot_bgcolor: "white",
      margin: { l: 60, r: 20, t: 50, b: 50 },
      xaxis: { title: { text: "Segment" }, showgrid: true, gridcolor: "#E9EEF5", showticklabels: true },
      yaxis: { title: { text: "Avg Profit ($)" }, rangemode: "tozero", showgrid: true, gridcolor: "#E9EEF5" },
    };
    const chartData = [
      {
        x: labels,
        y: meanProfit,
        type: "bar",
        marker: { color: colors },
        hovertemplate: "<b>%{x}</b><br>Profit: $%{y:,.2f}<extra></extra>",
      },
    ];
    Plotly.newPlot(el, chartData, layout, { responsive: true, displaylogo: false, displayModeBar: false });
  };

  const drawRegionChart = (Plotly: PlotlyGlobal, el = regionRef.current) => {
    if (!el) return;
    const { labels, meanProfit, colors } = analytics.profitByRegion;
    const layout = {
      title: { text: "Average Profit by Region" },
      template: "plotly_white",
      paper_bgcolor: "white",
      plot_bgcolor: "white",
      margin: { l: 60, r: 20, t: 50, b: 50 },
      xaxis: { title: { text: "Region" }, showgrid: true, gridcolor: "#E9EEF5", showticklabels: true },
      yaxis: { title: { text: "Avg Profit ($)" }, rangemode: "tozero", showgrid: true, gridcolor: "#E9EEF5" },
    };
    const chartData = [
      {
        x: labels,
        y: meanProfit,
        type: "bar",
        marker: { color: colors },
        hovertemplate: "<b>%{x}</b><br>Profit: $%{y:,.2f}<extra></extra>",
      },
    ];
    Plotly.newPlot(el, chartData, layout, { responsive: true, displaylogo: false, displayModeBar: false });
  };

  const drawCategoryChart = (Plotly: PlotlyGlobal, el = categoryRef.current) => {
    if (!el) return;
    const { labels, meanProfit, colors } = analytics.profitByCategory;
    const layout = {
      title: { text: "Average Profit by Product Category" },
      template: "plotly_white",
      paper_bgcolor: "white",
      plot_bgcolor: "white",
      margin: { l: 60, r: 20, t: 50, b: 50 },
      xaxis: { title: { text: "Category" }, showgrid: true, gridcolor: "#E9EEF5", showticklabels: true },
      yaxis: { title: { text: "Avg Profit ($)" }, rangemode: "tozero", showgrid: true, gridcolor: "#E9EEF5" },
    };
    const chartData = [
      {
        x: labels,
        y: meanProfit,
        type: "bar",
        marker: { color: colors },
        hovertemplate: "<b>%{x}</b><br>Profit: $%{y:,.2f}<extra></extra>",
      },
    ];
    Plotly.newPlot(el, chartData, layout, { responsive: true, displaylogo: false, displayModeBar: false });
  };

  const drawSubcategoryChart = (Plotly: PlotlyGlobal, el = subcategoryRef.current) => {
    if (!el) return;
    const { labels, meanProfit, colors } = analytics.profitBySubcategory;
    const layout = {
      title: { text: "Average Profit by Product Sub-Category" },
      template: "plotly_white",
      paper_bgcolor: "white",
      plot_bgcolor: "white",
      margin: { l: 100, r: 20, t: 50, b: 50 },
      yaxis: { title: { text: "Sub-Category" }, showgrid: true, gridcolor: "#E9EEF5" },
      xaxis: { title: { text: "Avg Profit ($)" }, rangemode: "tozero", showgrid: true, gridcolor: "#E9EEF5" },
    };
    const chartData = [
      {
        x: meanProfit,
        y: labels,
        type: "bar",
        marker: { color: colors },
        orientation: "h",
        hovertemplate: "<b>%{y}</b><br>Profit: $%{x:,.2f}<extra></extra>",
      },
    ];
    Plotly.newPlot(el, chartData, layout, { responsive: true, displaylogo: false, displayModeBar: false });
  };

  // OBJ2: Outlier Impact Chart
  const drawOutlierImpactChart = (Plotly: PlotlyGlobal, el = outlierImpactRef.current) => {
    if (!el) return;
    const { outlierComparison } = analytics;
    const labels = outlierComparison.map(r => r.metric);
    const changes = outlierComparison.map(r => r.changePct);
    const colors = changes.map(c => (c >= 0 ? PRIMARY : "#E8A400"));
    const layout = {
      template: "plotly_white",
      paper_bgcolor: "white",
      plot_bgcolor: "white",
      margin: { l: 100, r: 20, t: 30, b: 60 },
      xaxis: { title: { text: "% Change" }, showgrid: true, gridcolor: "#E9EEF5", zeroline: true, zerolinecolor: "#CBD5E1" },
      yaxis: { title: { text: "Metric" }, showgrid: true, gridcolor: "#E9EEF5" },
    };
    const chartData = [
      {
        x: changes,
        y: labels,
        type: "bar",
        marker: { color: colors },
        orientation: "h",
        hovertemplate: "<b>%{y}</b><br>Change: %{x:.2f}%<extra></extra>",
      },
    ];
    Plotly.newPlot(el, chartData, layout, { responsive: true, displaylogo: false, displayModeBar: false });
  };

  // OBJ2: Diverging % Change Chart (horizontal bar)
  const drawOutlierDivergingChart = (Plotly: PlotlyGlobal, el = outlierDivergingRef.current) => {
    if (!el) return;
    const { outlierComparison } = analytics;
    const labels = outlierComparison.map(r => r.metric);
    const changes = outlierComparison.map(r => r.changePct);
    const layout = {
      template: "plotly_white",
      paper_bgcolor: "white",
      plot_bgcolor: "white",
      margin: { l: 100, r: 20, t: 30, b: 60 },
      xaxis: { title: { text: "% Change" }, showgrid: true, gridcolor: "#E9EEF5", zeroline: true, zerolinecolor: "#CBD5E1" },
      yaxis: { title: { text: "Metric" }, showgrid: true, gridcolor: "#E9EEF5" },
    };
    const chartData = [
      {
        x: changes,
        y: labels,
        type: "bar",
        marker: { color: changes.map(c => (c >= 0 ? PRIMARY : "#E8A400")) },
        orientation: "h",
        hovertemplate: "<b>%{y}</b><br>Change: %{x:.2f}%<extra></extra>",
      },
    ];
    Plotly.newPlot(el, chartData, layout, { responsive: true, displaylogo: false, displayModeBar: false });
  };

  // OBJ1: Median Profit by Discount Level (point plot with CI)
  const drawDiscountPointChart = (Plotly: PlotlyGlobal, el = discountPointRef.current) => {
    if (!el) return;
    const discountBins = analytics.discountBins;
    const labels = discountBins.map(d => d.bin);
    
    // Calculate median and 95% CI for each bin
    const data = discountBins.map(d => {
      const vals = (d.profit || []).sort((a, b) => a - b);
      if (vals.length === 0) return { median: 0, ciLow: 0, ciHigh: 0 };
      
      const n = vals.length;
      const median = vals[Math.floor(n / 2)];
      
      // 95% CI using IQR method (approximate for large samples)
      const q1 = vals[Math.floor(n * 0.25)];
      const q3 = vals[Math.floor(n * 0.75)];
      const iqr = q3 - q1;
      const se = iqr / Math.sqrt(n);
      const ciLow = median - 1.96 * se;
      const ciHigh = median + 1.96 * se;
      
      return { median, ciLow, ciHigh };
    });
    
    const medians = data.map(d => d.median);
    const ciLow = data.map(d => d.ciLow);
    const ciHigh = data.map(d => d.ciHigh);
    
    const layout = {
      title: { text: "Median Profit by Discount Level" },
      template: "plotly_white",
      paper_bgcolor: "white",
      plot_bgcolor: "white",
      margin: { l: 60, r: 20, t: 50, b: 50 },
      xaxis: { title: { text: "Discount" }, showgrid: true, gridcolor: "#E9EEF5", showticklabels: true },
      yaxis: { title: { text: "Median Profit ($)" }, rangemode: "tozero", showgrid: true, gridcolor: "#E9EEF5" },
    };
    
    const chartData = [
      {
        x: labels,
        y: medians,
        type: "scatter",
        mode: "markers+lines",
        marker: { color: "#28a745", size: 10 },
        line: { color: "#28a745", width: 2 },
        error_y: {
          type: "data",
          symmetric: false,
          array: ciHigh.map((h, i) => h - medians[i]),
          arrayminus: ciLow.map((l, i) => medians[i] - l),
          visible: true,
          color: "#28a745",
          thickness: 2,
        },
        hovertemplate: "<b>%{x}</b><br>Median Profit: $%{y:,.2f}<br>95% CI: [$%{customdata[0]:,.2f}, $%{customdata[1]:,.2f}]<extra></extra>",
        customdata: ciLow.map((l, i) => [l, ciHigh[i]]),
      },
      {
        x: labels,
        y: new Array(labels.length).fill(0),
        type: "scatter",
        mode: "lines",
        line: { color: "#DC3545", dash: "dash", width: 1 },
        showlegend: false,
        hoverinfo: "skip",
      },
    ];
    
    Plotly.newPlot(el, chartData, layout, { responsive: true, displaylogo: false, displayModeBar: false });
  };

  // OBJ3: Median Profit by Quantity Band
  const drawQtyMedianChart = (Plotly: PlotlyGlobal, el = qtyMedianRef.current) => {
    if (!el) return;
    const quantityBins = analytics.quantityBins;
    const labels = quantityBins.map(q => q.bin);
    const medians = quantityBins.map(q => {
      const vals = q.profit || [];
      if (vals.length === 0) return 0;
      const sorted = [...vals].sort((a, b) => a - b);
      return sorted[Math.floor(sorted.length / 2)];
    });
    const layout = {
      title: { text: "Median Profit by Quantity Band" },
      template: "plotly_white",
      paper_bgcolor: "white",
      plot_bgcolor: "white",
      margin: { l: 60, r: 20, t: 50, b: 50 },
      xaxis: { title: { text: "Quantity Band" }, showgrid: true, gridcolor: "#E9EEF5", showticklabels: true },
      yaxis: { title: { text: "Median Profit ($)" }, rangemode: "tozero", showgrid: true, gridcolor: "#E9EEF5" },
    };
    const chartData = [
      {
        x: labels,
        y: medians,
        type: "bar",
        marker: { color: PRIMARY },
        hovertemplate: "<b>%{x}</b><br>Median Profit: $%{y:,.2f}<extra></extra>",
      },
    ];
    Plotly.newPlot(el, chartData, layout, { responsive: true, displaylogo: false, displayModeBar: false });
  };

  return (
    <div className="da-page">
      {/* OBJ1 — Profit by Factors */}
      <div className="section-title">Objective 1</div>
      <div className="section-sub">
        Average profit by Ship Mode, Segment, Region, Category, Sub-Category, and discount level.
      </div>

      <div style={{ display: "grid", gap: "24px", marginBottom: 24 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: 24 }}>
          <div className="card">
            <div className="chart-wrap">
              <div ref={shipModeRef} style={{ height: 320, width: "100%" }} />
            </div>
          </div>
          <div className="card">
            <div className="chart-wrap">
              <div ref={segmentRef} style={{ height: 320, width: "100%" }} />
            </div>
          </div>
          <div className="card">
            <div className="chart-wrap">
              <div ref={regionRef} style={{ height: 320, width: "100%" }} />
            </div>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: 24 }}>
          <div className="card">
            <div className="chart-wrap">
              <div ref={categoryRef} style={{ height: 320, width: "100%" }} />
            </div>
          </div>
          <div className="card">
            <div className="chart-wrap">
              <div ref={discountPointRef} style={{ height: 320, width: "100%" }} />
            </div>
          </div>
          <div className="card">
            <div className="chart-wrap">
              <div ref={subcategoryRef} style={{ height: 320, width: "100%" }} />
            </div>
          </div>
        </div>
      </div>

      {/* OBJ2 — Outliers */}
      <div className="section-title" style={{ marginTop: 12 }}>Objective 2 — Outlier Impact</div>
      <div className="section-sub">
        How outlier transactions affect key metrics.
      </div>

      <div style={{ display: "grid", gap: "24px", marginBottom: 24 }}>
        <div className="card">
          <div className="chart-wrap">
            <div ref={outlierImpactRef} style={{ height: 320, width: "100%" }} />
          </div>
        </div>
        <div className="card">
          <div className="chart-wrap">
            <div ref={outlierDivergingRef} style={{ height: 320, width: "100%" }} />
          </div>
        </div>
      </div>

      {/* OBJ3 — Quantity & Profit */}
      <div className="section-title" style={{ marginTop: 12 }}>Objective 3 — Quantity & Profitability</div>
      <div className="section-sub">
        Median profit by quantity band.
      </div>

      <div style={{ display: "grid", gap: "24px", marginBottom: 24 }}>
        <div className="card">
          <div className="chart-wrap">
            <div ref={qtyMedianRef} style={{ height: 320, width: "100%" }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default VisualizationsPage;