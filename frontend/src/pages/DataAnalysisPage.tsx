import type { DashboardData } from "../types";
import FactorProfitCard from "../components/analytics/FactorProfitCard";
import OutlierSection from "../components/analytics/OutlierSection";
import QuantitySection from "../components/analytics/QuantitySection";

interface DataAnalysisPageProps {
  data: DashboardData;
}

/** Data Analysis page — OBJ1, OBJ2, OBJ3 combined (data analysis only, no hypothesis tests). */
const DataAnalysisPage: React.FC<DataAnalysisPageProps> = ({ data }) => {
  const analytics = data.analytics;

  return (
    <div className="da-page">
      {/* OBJ1 — Profit drivers */}
      <div className="section-title">Objective 1 — What drives profit?</div>
      <div className="section-sub">
        Mean transaction profit by factor (Ship Mode, Segment, Region, Category).
      </div>
      <FactorProfitCard factorProfit={analytics.factorProfit} />

      {/* OBJ2 — Outliers */}
      <div className="section-title" style={{ marginTop: 12 }}>Objective 2 — Outlier transactions</div>
      <div className="section-sub">IQR method on Sales and Profit · Top/bottom orders.</div>
      <OutlierSection outlier={analytics.outlier} />

      {/* OBJ3 — Quantity & profitability */}
      <div className="section-title" style={{ marginTop: 12 }}>Objective 3 — Quantity & profitability</div>
      <div className="section-sub">
        Order quantity distribution and profit by quantity band.
      </div>
      <QuantitySection qband={analytics.qband} />
    </div>
  );
};

export default DataAnalysisPage;
