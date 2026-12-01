import type { DiscountBoxData } from "../../types";

interface DiscountBoxPlotProps {
  discountBox: DiscountBoxData[];
}

/** OBJ1.ipynb — Discount distribution by category (box + jittered points, exact notebook replication). */
const DiscountBoxPlot: React.FC<DiscountBoxPlotProps> = ({ discountBox }) => {
  const colorMap: Record<string, string> = { Technology: "#0071CE", Furniture: "#041F41", "Office Supplies": "#FFC220" };

  return (
    <div className="card da-c4">
      <div className="card-head">
        <div>
          <div className="eyebrow">Objective 1 · Discount analysis</div>
          <h2>Discount distribution by category</h2>
        </div>
      </div>
      <div className="box-grid">
        {discountBox.map((box) => (
          <BoxPlot key={box.category} box={box} color={colorMap[box.category]} />
        ))}
      </div>
    </div>
  );
};

function BoxPlot({ box, color }: { box: DiscountBoxData; color: string }) {
  const W = 140;
  const H = 140;
  const pad = 10;
  const plotH = H - pad * 2;
  const minVal = 0;
  const maxVal = 0.8;
  const scale = (v: number) => H - pad - ((v - minVal) / (maxVal - minVal)) * plotH;
  const cx = W / 2;
  const bw = 40;

  // Create deterministic jitter for points
  const jitteredPoints = box.points.map((p, i) => ({
    p,
    jitter: ((i * 7) % 10 - 5) / 10 * bw * 0.8,
  }));

  return (
    <div className="box-card">
      <div className="box-title" style={{ color }}>{box.category}</div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="140">
        {/* Whiskers */}
        <line x1={cx} y1={scale(box.whiskerLo)} x2={cx} y2={scale(box.q1)} stroke={color} strokeWidth={1.5} />
        <line x1={cx} y1={scale(box.q3)} x2={cx} y2={scale(box.whiskerHi)} stroke={color} strokeWidth={1.5} />
        {/* Caps */}
        <line x1={cx - 6} y1={scale(box.whiskerLo)} x2={cx + 6} y2={scale(box.whiskerLo)} stroke={color} strokeWidth={1.5} />
        <line x1={cx - 6} y1={scale(box.whiskerHi)} x2={cx + 6} y2={scale(box.whiskerHi)} stroke={color} strokeWidth={1.5} />
        {/* Box */}
        <rect
          x={cx - bw / 2}
          y={scale(box.q3)}
          width={bw}
          height={scale(box.q1) - scale(box.q3)}
          fill={color}
          opacity={0.25}
          stroke={color}
          strokeWidth={1.5}
        />
        {/* Median */}
        <line x1={cx - bw / 2} y1={scale(box.median)} x2={cx + bw / 2} y2={scale(box.median)} stroke={color} strokeWidth={2} />
        {/* Jittered points */}
        {jitteredPoints.map((jp, i) => (
          <circle
            key={i}
            cx={cx + jp.jitter}
            cy={scale(jp.p)}
            r={1.5}
            fill={color}
            opacity={0.5}
          />
        ))}
      </svg>
    </div>
  );
}

export default DiscountBoxPlot;
