import { cx } from "../../lib/format";
import { POOL_STATUS, TONE_BAR } from "./poolStyles";

export function PoolStatusChip({ status, className }) {
  const s = POOL_STATUS[status] ?? { label: status, chip: "bg-st-blocked-bg text-st-blocked" };
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", s.chip, className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {s.label}
    </span>
  );
}

export function CapacityBar({ value, tone = "ok", className }) {
  return (
    <div className={cx("h-2 rounded-full bg-forest-50", className)} aria-hidden>
      <div className={cx("h-full rounded-full", TONE_BAR[tone])} style={{ width: `${Math.min(100, Math.round(value * 100))}%` }} />
    </div>
  );
}

export function CapacityHint({ className }) {
  return (
    <p className={cx("text-xs text-muted", className)}>
      Sample capacity: 4 slots × 25 guests — <span className="font-medium text-copper">capacity to be confirmed</span> by the resort.
    </p>
  );
}

export function DetailRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon aria-hidden className="mt-0.5 shrink-0 text-lg text-muted" />
      <span className="w-28 shrink-0 text-sm text-muted">{label}</span>
      <span className="min-w-0 flex-1 text-sm text-ink">{children}</span>
    </div>
  );
}
