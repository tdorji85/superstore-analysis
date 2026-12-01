import { fmtK, fmtM, fmtPct } from "../../format";
import type { OutlierData } from "../../types";

interface OutlierSectionProps {
  outlier: OutlierData;
}

/** OBJ2.ipynb — Outlier analysis: IQR counts + top/bottom transactions (exact notebook replication). */
const OutlierSection: React.FC<OutlierSectionProps> = ({ outlier }) => {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Header stats in one card */}
      <div className="card da-c12">
        <div className="card-head">
          <div>
            <div className="eyebrow">Objective 2 · Outliers</div>
            <h2>Outlier transactions (IQR method)</h2>
          </div>
          <div className="hint">Sales IQR 1.5× · Profit IQR 1.5×</div>
        </div>

        <div className="stat-line" style={{ marginTop: 8 }}>
          <div className="stat-pill"><b>{outlier.salesOutliers.toLocaleString()}</b> sales outliers</div>
          <div className="stat-pill"><b>{outlier.profitOutliers.toLocaleString()}</b> profit outliers</div>
          <div className="stat-pill"><b>{outlier.anyOutliers.toLocaleString()}</b> any outlier <span className="muted">({fmtPct(outlier.anyOutliersPct)})</span></div>
        </div>
      </div>

      {/* Three tables in a grid */}
      <div className="da-grid" style={{ gap: 10, marginTop: 8 }}>
        {/* Top 10 by Sales */}
        <div className="card da-c4">
          <div className="mini-title">Top 10 by Sales</div>
          <table className="outlier-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th className="num">Sales</th>
                <th>Customer</th>
                <th>Category</th>
                <th>Sub-Category</th>
                <th className="num">Disc %</th>
              </tr>
            </thead>
            <tbody>
              {outlier.topSales.map((r, i) => (
                <tr key={`sales-${r.orderId}-${i}`}>
                  <td>{r.orderId.slice(-8)}</td>
                  <td className="num" style={{ fontWeight: 600 }}>{fmtM(r.sales)}</td>
                  <td>{r.customer}</td>
                  <td>{r.category}</td>
                  <td>{r.subCategory}</td>
                  <td className="num">{fmtPct(r.discount * 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Top 10 by Profit */}
        <div className="card da-c4">
          <div className="mini-title">Top 10 by Profit</div>
          <table className="outlier-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th className="num">Profit</th>
                <th>Customer</th>
                <th>Category</th>
                <th>Sub-Category</th>
                <th className="num">Disc %</th>
              </tr>
            </thead>
            <tbody>
              {outlier.topProfit.map((r, i) => (
                <tr key={`profit-${r.orderId}-${i}`}>
                  <td>{r.orderId.slice(-8)}</td>
                  <td className="num" style={{ fontWeight: 600 }}>{fmtK(r.profit)}</td>
                  <td>{r.customer}</td>
                  <td>{r.category}</td>
                  <td>{r.subCategory}</td>
                  <td className="num">{fmtPct(r.discount * 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bottom 10 losses */}
        <div className="card da-c4">
          <div className="mini-title">Bottom 10 losses</div>
          <table className="outlier-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th className="num">Loss</th>
                <th>Customer</th>
                <th>Category</th>
                <th>Sub-Category</th>
                <th className="num">Disc %</th>
              </tr>
            </thead>
            <tbody>
              {outlier.bottomProfit.map((r, i) => (
                <tr key={`loss-${r.orderId}-${i}`}>
                  <td>{r.orderId.slice(-8)}</td>
                  <td className="num" style={{ fontWeight: 600, color: "#C00" }}>{fmtK(Math.abs(r.profit))}</td>
                  <td>{r.customer}</td>
                  <td>{r.category}</td>
                  <td>{r.subCategory}</td>
                  <td className="num">{fmtPct(r.discount * 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default OutlierSection;