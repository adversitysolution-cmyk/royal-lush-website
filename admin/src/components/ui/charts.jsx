// Lightweight SVG charts in the mockups' style (no chart library).
import { useId } from "react";
import { cx } from "../../lib/format";

/** Donut ring with a centred value, e.g. occupancy 79%. */
export function Ring({ value, size = 96, stroke = 10, label, sublabel, color = "#185936", track = "#e4efe7", className }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <div className={cx("relative inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label ?? Math.round(pct * 100) + "%"}${sublabel ? " " + sublabel : ""}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="absolute flex flex-col items-center leading-none" aria-hidden>
        <span className="font-heading text-ink" style={{ fontSize: size * 0.24 }}>
          {label ?? `${Math.round(pct * 100)}%`}
        </span>
        {sublabel && <span className="mt-1 text-xs text-muted">{sublabel}</span>}
      </span>
    </div>
  );
}

/**
 * Area/line chart with value labels, like "Occupancy Trend".
 * points: [{ label, value }] with value 0..1 when `percent`, otherwise any number.
 */
export function AreaChart({ points, height = 220, percent = true, highlightLast = true, formatValue, ariaLabel }) {
  const gid = useId();
  const W = 640;
  const H = height;
  const pad = { l: 40, r: 22, t: 28, b: 28 };
  const inset = 18; // first/last points sit inside the plot so their labels never touch the axis
  const max = percent ? 1 : Math.max(1, ...points.map((p) => p.value)) * 1.15;
  const x = (i) => pad.l + inset + (i * (W - pad.l - pad.r - 2 * inset)) / Math.max(1, points.length - 1);
  const y = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join(" ");
  const area = `${line} L${x(points.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`;
  const fmt = formatValue ?? ((v) => (percent ? `${Math.round(v * 100)}%` : String(v)));
  const ticks = percent ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [0, max / 2, max];
  const showLabels = points.length <= 10;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel ?? `Trend: ${points.map((p) => `${p.label} ${fmt(p.value)}`).join(", ")}`}>
      <defs>
        <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#1f6b43" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#1f6b43" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#ece6de" />
          <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#5f6b66">
            {percent ? `${Math.round(t * 100)}%` : Math.round(t)}
          </text>
        </g>
      ))}
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke="#1f6b43" strokeWidth="2.5" strokeLinejoin="round" />
      {points.map((p, i) => {
        const last = i === points.length - 1;
        const step = Math.ceil(points.length / 8);
        return (
          <g key={i}>
            {(showLabels || last) && <circle cx={x(i)} cy={y(p.value)} r={last && highlightLast ? 5 : 3.5} fill="#fff" stroke="#1f6b43" strokeWidth="2" />}
            {showLabels && !last && (
              <text x={x(i)} y={y(p.value) - 10} textAnchor="middle" fontSize="11" fill="#1d2a24">
                {fmt(p.value)}
              </text>
            )}
            {last && highlightLast && (
              <g>
                <rect x={x(i) - 22} y={y(p.value) - 30} width="44" height="20" rx="6" fill="#185936" />
                <text x={x(i)} y={y(p.value) - 16} textAnchor="middle" fontSize="11" fill="#fff" fontWeight="600">
                  {fmt(p.value)}
                </text>
              </g>
            )}
            {(i % step === 0 || last) && (
              <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#5f6b66">
                {p.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Horizontal bars, e.g. payment status by stream. */
export function BarList({ items, format = (v) => v }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="flex flex-col gap-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-ink">{i.label}</span>
            <span className="font-medium text-ink">{format(i.value)}</span>
          </div>
          <div className="h-2.5 rounded-full bg-forest-50">
            <div className={cx("h-full rounded-full", i.className ?? "bg-forest-600")} style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
