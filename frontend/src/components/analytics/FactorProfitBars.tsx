import { fmtK } from "../../format";
import type { FactorProfitData } from "../../types";

interface FactorProfitBarsProps {
  factorProfit: FactorProfitData;
}

interface BarGroup {
  title: string;
  items: { label: string; meanProfit: number }[];
}

/** OBJ1.ipynb — Mean profit by Ship Mode, Segment, Region, Category (exact notebook replication). */
const FactorProfitBars: React.FC<FactorProfitBarsProps> = ({ factorProfit }) => {
  const groups: BarGroup[] = [
    { title: "Ship Mode", items: factorProfit.shipMode },
    { title: "Segment", items: factorProfit.segment },
    { title: "Region", items: factorProfit.region },
    { title: "Category", items: factorProfit.category },
  ];

  return (
    <div className="card da-c4">
      <div className="card-head">
        <div>
          <div className="eyebrow">Objective 1 · Profit drivers</div>
          <h2>Mean profit by factor</h2>
        </div>
      </div>
      <div className="factor-grid">
        {groups.map((g) => (
          <MiniBars key={g.title} group={g} />
        ))}
      </div>
    </div>
  );
};

function MiniBars({ group }: { group: BarGroup }) {
  const W = 200;
  const H = 96;
  const padL = 8;
  const padB = 20;
  const padT = 14;
  const maxAbs = Math.max(...group.items.map((i) => Math.abs(i.meanProfit)), 1);
  const zero = padT + (H - padT - padB) / 2;
  const bw = (W - padL * 2) / group.items.length;

  return (
    <div>
      <div className="mini-title">{group.title}</div>
      <svg className="mini-bars" viewBox={`0 0 ${W} ${H}`} width="100%">
        {group.items.map((it, i) => {
          const h = (Math.abs(it.meanProfit) / maxAbs) * (H - padT - padB - 6);
          const x = padL + i * bw + bw * 0.15;
          const w = bw * 0.7;
          const y = it.meanProfit >= 0 ? zero - h : zero;
          return (
            <g key={it.label}>
              <rect x={x} y={y} width={w} height={Math.max(h, 1)} rx={2}
                fill={it.meanProfit >= 0 ? "var(--blue)" : "var(--yellow-deep)"} opacity={0.92} />
              <text x={x + w / 2} y={it.meanProfit >= 0 ? y - 3 : y + h + 9} textAnchor="middle" className="bar-val">
                {fmtK(it.meanProfit)}
              </text>
              <text x={x + w / 2} y={H - 6} textAnchor="middle">
                {it.label.length > 12 ? it.label.slice(0, 11) + "…" : it.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default FactorProfitBars;
