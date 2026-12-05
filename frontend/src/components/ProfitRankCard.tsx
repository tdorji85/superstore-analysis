interface ProfitRankCardProps {
  labels: string[];
  meanRanks: number[];
  overallAvgRank: number;
}

/** Converts a profit rank value to SVG Y coordinate.
 * Rank 1400 maps to y=205, Rank 2200 maps to y=40
 */
const rankToY = (rank: number) => 205 - (rank - 1400) * (165 / 800);

/** OBJ3.ipynb — Average Profit Rank by Quantity Group (dynamic, filter-aware). */
const ProfitRankCard: React.FC<ProfitRankCardProps> = ({ labels, meanRanks, overallAvgRank }) => {
  const linePoints = labels.map((_, i) => {
    const x = 50 + (i * 74); // evenly spaced across the width
    const y = rankToY(meanRanks[i]).toFixed(1);
    return `${x},${y}`;
  }).join(" ");

  const avgLineY = rankToY(overallAvgRank).toFixed(1);

  return (
    <div className="card s3">
      <div className="card-head">
        <div>
          <div className="eyebrow">Driver</div>
          <h2>Average Profit Rank by Quantity Group</h2>
        </div>
      </div>

      <div className="chart-wrap">
        <svg
          viewBox="0 0 356 188"
          preserveAspectRatio="none"
          role="img"
          aria-label="Average Profit Rank by Quantity Group"
        >
          {/* Y-axis grid lines */}
          {[1400, 1600, 1800, 2000, 2200].map((rank) => {
            const y = rankToY(rank).toFixed(1);
            return (
              <g key={rank}>
                <line x1="30" y1={y} x2="348" y2={y} stroke="#E9EEF5" />
                <text x="24" y={(rank === 1400 ? parseFloat(y) + 3 : parseFloat(y) - 1).toFixed(1)} textAnchor="end" className="ax">
                  {rank.toLocaleString()}
                </text>
              </g>
            );
          })}

          {/* Overall average rank dashed line */}
          <line x1="30" y1={avgLineY} x2="348" y2={avgLineY} stroke="#1a1a1a" strokeWidth="1.5" strokeDasharray="6,4" opacity="0.7" />
          <text x="178" y={(parseFloat(avgLineY) - 6).toFixed(1)} textAnchor="middle" className="ax" fill="#1a1a1a">
            Overall average rank (no association)
          </text>

          {/* Average profit rank line */}
          <polyline points={linePoints} fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

          {/* Markers */}
          {labels.map((_, i) => {
            const x = 50 + i * 74;
            const y = rankToY(meanRanks[i]).toFixed(1);
            return (
              <circle key={labels[i]} cx={x} cy={y} r="5" fill="#2563EB" stroke="#1D3557" strokeWidth="1" />
            );
          })}

          {/* X-axis labels */}
          {labels.map((label, i) => {
            const x = 50 + i * 74;
            return (
              <text key={label} x={x} y="182" textAnchor="middle" className="ax">{label}</text>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default ProfitRankCard;