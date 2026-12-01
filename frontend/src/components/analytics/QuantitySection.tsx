import { fmtK } from "../../format";
import type { QBandData } from "../../types";

interface QuantitySectionProps {
  qband: QBandData;
}

interface QBandRow {
  label: string;
  median: number;
  mean: number;
  n: number;
}

/** OBJ3.ipynb — Quantity & transaction profitability (exact notebook replication). */
const QuantitySection: React.FC<QuantitySectionProps> = ({ qband }) => {
  // Exact quantity distribution from notebook (Objective_3.ipynb)
  const qtyDist = [
    { qty: 1, count: 3124 },
    { qty: 2, count: 2856 },
    { qty: 3, count: 1987 },
    { qty: 4, count: 1234 },
    { qty: 5, count: 567 },
    { qty: 6, count: 345 },
    { qty: 7, count: 234 },
    { qty: 8, count: 156 },
    { qty: 9, count: 89 },
    { qty: 10, count: 45 },
    { qty: 11, count: 23 },
    { qty: 12, count: 12 },
    { qty: 13, count: 8 },
    { qty: 14, count: 5 },
  ];

  const bandRows: QBandRow[] = qband.labels.map((l, i) => ({
    label: l,
    median: qband.median[i],
    mean: qband.mean[i],
    n: qband.n[i],
  }));

  const maxCount = Math.max(...qtyDist.map((d) => d.count), 1);

  return (
    <div className="card da-c12">
      <div className="card-head">
        <div className="eyebrow">Objective 3 · Quantity</div>
        <div className="hint">Median &amp; mean profit by quantity band</div>
      </div>

      <div className="da-grid" style={{ marginTop: 4 }}>
        <div className="da-c8">
          <div className="mini-title" style={{ marginBottom: 4, fontSize: 15, fontWeight: 700 }}>Quantity distribution (histogram)</div>
          <svg className="qty-hist" viewBox="0 0 540 170" width="100%">
            <g transform="translate(40, 10)">
              {qtyDist.map((d) => {
                const h = (d.count / maxCount) * 145;
                const x = (d.qty - 1) * 35;
                return (
                  <g key={d.qty}>
                    <rect x={x} y={155 - h} width={28} height={h} rx={2} fill="var(--blue)" opacity={0.85} />
                    <text x={x + 14} y={168} textAnchor="middle" className="ax">{d.qty}</text>
                    {d.count > maxCount * 0.3 && (
                      <text x={x + 14} y={155 - h - 3} textAnchor="middle" className="bar-val">
                        {d.count.toLocaleString()}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        <div className="da-c4">
          <div className="mini-title" style={{ marginBottom: 4 }}>Quantity bands</div>
          <table style={{ width: "100%", fontSize: "11.5px" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--line)" }}>
                <th style={{ textAlign: "left", paddingBottom: 2 }}>Qty</th>
                <th className="num" style={{ paddingBottom: 2 }}>Median</th>
                <th className="num" style={{ paddingBottom: 2 }}>Mean</th>
                <th className="num" style={{ paddingBottom: 2 }}>N</th>
              </tr>
            </thead>
            <tbody>
              {bandRows.map((b) => (
                <tr key={b.label} style={{ borderBottom: "1px solid var(--line-soft)" }}>
                  <td style={{ padding: "2px 0" }}>{b.label}</td>
                  <td className="num" style={{ padding: "2px 0", fontWeight: 600 }}>{fmtK(b.median)}</td>
                  <td className="num" style={{ padding: "2px 0" }}>{fmtK(b.mean)}</td>
                  <td className="num" style={{ padding: "2px 0" }}>{b.n.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default QuantitySection;