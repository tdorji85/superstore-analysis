import type { SubCategoryData } from "../types";
import { fmtK } from "../format";

interface SubCategoryCardProps {
  subcat: SubCategoryData;
}

const MAX_W = 210;
const LABEL_X = 85;
const BASE_H = 10.5;
const STEP = 18;
const PAD = 4;

const OMIT = new Set(["Machines", "Labels", "Art", "Envelopes", "Furnishings"]);

const SubCategoryCard: React.FC<SubCategoryCardProps> = ({ subcat }) => {
  const rows = subcat.labels
    .map((name, i) => ({ name, sales: subcat.sales[i], profit: subcat.profit[i] }))
    .filter((r) => !OMIT.has(r.name));

  const maxAbs = Math.max(...rows.map((r) => Math.abs(r.profit)), 1);
  const scale = MAX_W / maxAbs;
  const totalH = BASE_H + rows.length * STEP + PAD * 2;

  return (
    <div className="card s5">
      <div className="card-head">
        <div>
          <div className="eyebrow">Portfolio</div>
          <h2>Profit by sub-category</h2>
        </div>
        <div className="legend">
          <span><i style={{ background: "var(--blue)" }}></i>Profit</span>
          <span><i style={{ background: "var(--ink)" }}></i>Loss</span>
        </div>
      </div>

      <div className="chart-wrap">
        <svg
          viewBox={`0 0 620 ${totalH.toFixed(1)}`}
          preserveAspectRatio="none"
          role="img"
          aria-label="Profit by sub-category"
        >
          <line x1={336} y1={PAD} x2={336} y2={totalH - PAD} stroke="#C9D5E4" />
          {rows.map((r, i) => {
            const barY = BASE_H + i * STEP;
            const labelY = barY + 3;
            const positive = r.profit >= 0;
            const width = Math.abs(r.profit) * scale;
            const x = positive ? 336 : 336 - width;
            const valueX = positive ? 336 + width + 5 : x - 5;

            return (
              <g key={r.name}>
                <text x={LABEL_X} y={labelY.toFixed(1)} textAnchor="end" className="cat" dominantBaseline="middle">
                  {r.name}
                </text>
                <rect
                  x={x.toFixed(1)}
                  y={barY.toFixed(1)}
                  width={width.toFixed(1)}
                  height={9}
                  rx="2"
                  fill={positive ? "#0071CE" : "#041F41"}
                >
                  <title>{`${r.name}\nSales ${fmtK(r.sales)}\nProfit ${fmtK(r.profit)}`}</title>
                </rect>
                <text
                  x={valueX.toFixed(1)}
                  y={labelY.toFixed(1)}
                  textAnchor={positive ? "start" : "end"}
                  className="val-sm"
                  dominantBaseline="middle"
                >
                  {fmtK(r.profit)}
                </text>
              </g>
            );
          })}
          <line x1="100" y1={BASE_H + 2.5 * STEP} x2="572" y2={BASE_H + 2.5 * STEP} stroke="#DCE5F0" strokeDasharray="3 3" />
        </svg>
      </div>
    </div>
  );
};

export default SubCategoryCard;