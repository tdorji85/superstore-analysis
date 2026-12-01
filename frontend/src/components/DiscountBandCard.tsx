import type { DiscountBandData } from "../types";
import { fmtK } from "../format";

interface DiscountBandCardProps {
  band: DiscountBandData;
}

const ZERO_Y = 58.7;
const Y_PER_PCT = 0.9925;
const BAR_W = 38.2;
const BAR_X = [50.7, 130.2, 209.7, 289.2];
const GRID = [-80, -40, 0, 40];
const SHORT = ["0%", "\u226420%", "21\u201340%", ">40%"];

const signed = (v: number) => `${v < 0 ? "\u2212" : ""}${Math.abs(v)}`;

const DiscountBandCard: React.FC<DiscountBandCardProps> = ({ band }) => {
  return (
    <div className="card s3">
      <div className="card-head">
        <div>
          <div className="eyebrow">Driver</div>
          <h2>Margin by discount band</h2>
        </div>
      </div>

      <div className="chart-wrap">
        <svg
          viewBox="0 0 356 188"
          preserveAspectRatio="none"
          role="img"
          aria-label="Profit margin by discount band"
        >
          {GRID.map((g) => {
            const y = ZERO_Y - g * Y_PER_PCT;
            return (
              <g key={g}>
                <line x1="30" y1={y.toFixed(1)} x2="348" y2={y.toFixed(1)} stroke="#E9EEF5" />
                <text x="24" y={(y + 3).toFixed(1)} textAnchor="end" className="ax">
                  {`${signed(g)}%`}
                </text>
              </g>
            );
          })}
          <line x1="30" y1={ZERO_Y} x2="348" y2={ZERO_Y} stroke="#A9B8CB" />

          {band.labels.map((label, i) => {
            const v = band.margin[i];
            const positive = v >= 0;
            const h = Math.abs(v) * Y_PER_PCT;
            const y = positive ? ZERO_Y - h : ZERO_Y;
            const fill = i < 2 ? "#0071CE" : "#041F41";
            const valueY = positive ? y - 6 : ZERO_Y + h + 13;
            const cx = BAR_X[i] + BAR_W / 2;
            return (
              <g key={label}>
                <rect
                  x={BAR_X[i].toFixed(1)}
                  y={y.toFixed(1)}
                  width={BAR_W}
                  height={h.toFixed(1)}
                  rx="3"
                  fill={fill}
                >
                  <title>{`${label}\nMargin ${v.toFixed(1)}%\nProfit ${fmtK(band.profit[i])}\n${band.n_rows[i].toLocaleString()} rows`}</title>
                </rect>
                <text
                  x={cx.toFixed(1)}
                  y={valueY.toFixed(1)}
                  textAnchor="middle"
                  className="val-sm"
                  style={{ fill }}
                >
                  {`${signed(Math.round(v))}%`}
                </text>
                <text x={cx.toFixed(1)} y="165" textAnchor="middle" className="cat">
                  {SHORT[i]}
                </text>
                <text x={cx.toFixed(1)} y="179" textAnchor="middle" className="ax">
                  {fmtK(band.profit[i])}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default DiscountBandCard;
