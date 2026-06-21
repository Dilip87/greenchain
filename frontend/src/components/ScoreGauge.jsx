// An instrument-style arc gauge for the Green Score (0-100).
// Colour follows carbon category so the number and its hue agree at a glance.
const COLOR = { HIGH: 'var(--high)', MEDIUM: 'var(--medium)', LOW: 'var(--low)' };

export default function ScoreGauge({ value, category, size = 56 }) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value)) / 100;
  const stroke = COLOR[category] || 'var(--muted)';
  return (
    <div className="gauge" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="5" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={stroke} strokeWidth="5" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="num" style={{ color: stroke }}>{value}</span>
    </div>
  );
}
