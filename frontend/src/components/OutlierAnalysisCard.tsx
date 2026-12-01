import { memo } from "react";

interface OutlierAnalysisCardProps {
  className?: string;
}

const OutlierAnalysisCard: React.FC<OutlierAnalysisCardProps> = memo(({ className = "" }) => {
  const groups = [
    { name: "High-Sales Outlier", n: 1167, loss: 259, noLoss: 908, lossRate: 22.19 },
    { name: "Other Transaction", n: 8827, loss: 1612, noLoss: 7215, lossRate: 18.26 }
  ];
  const chi2 = 12.84;
  const pVal = 0.0003;

  return (
    <div className={`card s4 ${className}`}>
      <div className="card-head">
        <div>
          <span className="eyebrow">Loss Analysis</span>
          <h3 style={{ fontSize: "13px", margin: "2px 0 0" }}>χ² = {chi2.toFixed(2)}<span style={{ fontSize: "9px", fontWeight: "normal", opacity: 0.7, marginLeft: "4px" }}>p = {pVal.toFixed(4)}</span></h3>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        {/* Simple bar chart for loss rates */}
        <div style={{ display: "flex", flexDirection: "column", gap: "6px", flex: 1, minHeight: 0 }}>
          {groups.map((g, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <div style={{ fontSize: "9px", color: "#6E8097", width: "80px" }}>{g.name}</div>
              <div style={{ flex: 1, background: "#F1F5F9", borderRadius: "4px", height: "18px", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${g.lossRate}%`,
                    height: "100%",
                    background: "linear-gradient(90deg, #0071CE 0%, #00539B 100%)",
                    borderRadius: "4px 0 0 4px"
                  }}
                />
              </div>
              <div style={{ fontSize: "9px", fontWeight: 650, width: "40px", textAlign: "right" }}>{g.lossRate.toFixed(1)}%</div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div style={{ fontSize: "9px", marginTop: "6px", paddingTop: "6px", borderTop: "1px solid #EDF2F8" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#5A6B81" }}>
            <span>N</span>
            <span>Loss</span>
            <span>No Loss</span>
          </div>
          {groups.map((g, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#5A6B81" }}>{g.n.toLocaleString()}</span>
              <span style={{ color: "#0071CE", fontWeight: 650 }}>{g.loss.toLocaleString()}</span>
              <span style={{ color: "#FFC220", fontWeight: 650 }}>{g.noLoss.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

export default OutlierAnalysisCard;