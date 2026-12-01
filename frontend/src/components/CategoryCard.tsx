import { useState } from "react";
import type { CategoryData } from "../types";
import { fmtK, fmtM } from "../format";

interface CategoryCardProps {
  category: CategoryData;
}

const R = 72;
const CIRC = 2 * Math.PI * R;

const CategoryCard: React.FC<CategoryCardProps> = ({ category }) => {
  const total = category.total_sales;
  const [hovered, setHovered] = useState<number | null>(null);

  let acc = 0;
  const arcs = category.labels.map((name, i) => {
    const frac = category.sales[i] / total;
    const len = frac * CIRC;
    const offset = -acc * CIRC;
    acc += frac;
    return {
      name,
      len,
      offset,
      color: category.colors[i],
      sales: category.sales[i],
      profit: category.profit[i],
      pct: frac * 100,
    };
  });

  const active = hovered !== null ? arcs[hovered] : null;

  return (
    <div className="card s4">
      <div className="card-head">
        <div>
          <div className="eyebrow">Mix</div>
          <h2>Sales by category</h2>
        </div>
        <div className="hint">{active ? "Hover to reset" : "Hover a slice"}</div>
      </div>

      <div className="cat-body">
        <svg
          className="donut"
          viewBox="0 0 200 200"
          role="img"
          aria-label="Sales by category"
          onMouseLeave={() => setHovered(null)}
        >
          <circle cx="100.0" cy="100.0" r={R} fill="none" stroke="#EDF2F8" strokeWidth={22} />
          {arcs.map((a, i) => (
            <circle
              key={a.name}
              cx="100.0"
              cy="100.0"
              r={R}
              fill="none"
              stroke={a.color}
              strokeWidth={hovered === i ? 26 : 22}
              strokeDasharray={`${a.len.toFixed(2)} ${(CIRC - a.len).toFixed(2)}`}
              strokeDashoffset={a.offset.toFixed(2)}
              transform="rotate(-90 100.0 100.0)"
              strokeLinecap="butt"
              opacity={hovered === null || hovered === i ? 1 : 0.3}
              style={{ transition: "stroke-width 150ms ease, opacity 150ms ease", cursor: "pointer" }}
              tabIndex={0}
              aria-label={`${a.name}: ${fmtK(a.sales)}, ${a.pct.toFixed(1)}% of sales`}
              onMouseEnter={() => setHovered(i)}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered(null)}
            >
              <title>{`${a.name} — ${fmtK(a.sales)} (${a.pct.toFixed(1)}%)`}</title>
            </circle>
          ))}
          {active ? (
            <>
              <text x="100.0" y="94.0" textAnchor="middle" className="donut-s" style={{ fill: active.color }}>
                {active.name.toUpperCase()}
              </text>
              <text x="100.0" y="112.0" textAnchor="middle" className="donut-k" style={{ fontSize: 15 }}>
                {fmtK(active.sales)}
              </text>
              <text x="100.0" y="126.0" textAnchor="middle" className="donut-s" style={{ letterSpacing: ".05em" }}>
                {`${active.pct.toFixed(1)}% OF SALES`}
              </text>
            </>
          ) : (
            <>
              <text x="100.0" y="97.0" textAnchor="middle" className="donut-k">
                {fmtM(total)}
              </text>
              <text x="100.0" y="113.0" textAnchor="middle" className="donut-s">
                TOTAL SALES
              </text>
            </>
          )}
        </svg>

        <div className="cat-legend">
          {arcs.map((a, i) => (
            <div
              className="leg-row"
              key={a.name}
              style={{
                opacity: hovered === null || hovered === i ? 1 : 0.45,
                cursor: "pointer",
                transition: "opacity 150ms ease",
              }}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            >
              <span className="dot" style={{ background: a.color }}></span>
              <span className="leg-name">{a.name}</span>
              <span className="leg-val">{fmtK(a.sales)}</span>
              <span className="leg-pct">{a.pct.toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>

      <div className="kv-1">
        <span>{active ? "Profit earned" : "Most profitable category"}</span>
        <b>
          {active
            ? `${active.name} · ${fmtK(active.profit)}`
            : `${category.top_category} · ${fmtK(category.top_category_profit)}`}
        </b>
      </div>
    </div>
  );
};

export default CategoryCard;
