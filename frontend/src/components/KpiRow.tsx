import type { CSSProperties, ReactNode } from "react";
import type { KPI, SparkData } from "../types";
import { fmtDelta } from "../format";

interface KpiRowProps {
  kpis: KPI;
  spark: SparkData;
}

interface KpiItem {
  label: string;
  value: string;
  foot: ReactNode;
  accent: string;
  path: string;
  sparkColor: string;
}

const Spark: React.FC<{ path: string; color: string }> = ({ path, color }) => (
  <span className="kpi-spark">
    <svg viewBox="0 0 62 20" className="spark" preserveAspectRatio="none">
      <path d={`M ${path} L 61,19 L 1,19 Z`} fill={color} opacity="0.14" />
      <path
        d={`M ${path}`}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  </span>
);

const KpiRow: React.FC<KpiRowProps> = ({ kpis, spark }) => {
  const marginPp = kpis.margin_pp; // negative
  const marginPillClass = marginPp < 0 ? "pill down" : "pill";

  const items: KpiItem[] = [
    {
      label: "TOTAL PROFIT",
      value: `$${(kpis.total_profit / 1e3).toFixed(1)}K`,
      foot: (
        <>
          <span className="pill up">{fmtDelta(kpis.profit_yoy)}</span>
          <span className="muted">vs 2013</span>
        </>
      ),
      accent: "#FFC220",
      path: spark.profit_path,
      sparkColor: "#E8A400",
    },
    {
      label: "PROFIT MARGIN",
      value: `${kpis.margin.toFixed(1)}%`,
      foot: (
        <>
          <span className={marginPillClass}>
            {marginPp < 0 ? "\u2212" : "\u25B2 "}
            {Math.abs(marginPp).toFixed(1)} pp
          </span>
          <span className="muted">vs 2013</span>
        </>
      ),
      accent: "#041F41",
      path: spark.margin_path,
      sparkColor: "#041F41",
    },
    {
      label: "ORDERS",
      value: kpis.n_orders.toLocaleString(),
      foot: (
        <>
          <span className="pill up">{fmtDelta(kpis.orders_yoy)}</span>
          <span className="muted">vs 2013</span>
        </>
      ),
      accent: "#0071CE",
      path: spark.orders_path,
      sparkColor: "#0071CE",
    },
    {
      label: "AVG DISCOUNT",
      value: `${kpis.avg_discount.toFixed(1)}%`,
      foot: (
        <>
          <span className="pill warn">{kpis.loss_rate.toFixed(1)}%</span>
          <span className="muted">of rows at a loss</span>
        </>
      ),
      accent: "#041F41",
      path: spark.discount_path,
      sparkColor: "#041F41",
    },
  ];

  return (
    <section className="kpis">
      {items.map((item) => (
        <div
          className="kpi"
          key={item.label}
          style={{ "--accent": item.accent } as CSSProperties}
        >
          <div className="kpi-top">
            <span className="kpi-label">{item.label}</span>
            <Spark path={item.path} color={item.sparkColor} />
          </div>
          <div className="kpi-value">{item.value}</div>
          <div className="kpi-foot">{item.foot}</div>
        </div>
      ))}
    </section>
  );
};

export default KpiRow;
