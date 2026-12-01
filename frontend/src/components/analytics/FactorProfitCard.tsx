import { fmtK } from "../../format";
import type { FactorProfitData } from "../../types";

interface FactorProfitCardProps {
  factorProfit: FactorProfitData;
}

/** OBJ1 data analysis — mean transaction profit by factor level (descriptive, no hypothesis test). */
const FactorProfitCard: React.FC<FactorProfitCardProps> = ({ factorProfit }) => {
  const groups = [
    { title: "Ship Mode", rows: factorProfit.shipMode },
    { title: "Segment", rows: factorProfit.segment },
    { title: "Region", rows: factorProfit.region },
    { title: "Category", rows: factorProfit.category },
  ];

  return (
    <div className="da-grid" style={{ gap: 14, marginTop: 8 }}>
      {groups.map((g) => (
        <div key={g.title} className="card da-c6">
          <div className="mini-title">{g.title}</div>
          <table className="factor-table">
            <thead>
              <tr>
                <th>Level</th>
                <th className="num">Mean profit</th>
              </tr>
            </thead>
            <tbody>
              {g.rows.map((r) => (
                <tr key={r.label}>
                  <td>{r.label}</td>
                  <td
                    className="num"
                    style={{
                      fontWeight: 600,
                      color: r.meanProfit >= 0 ? "var(--ink)" : "#C00",
                    }}
                  >
                    {fmtK(r.meanProfit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
};

export default FactorProfitCard;
