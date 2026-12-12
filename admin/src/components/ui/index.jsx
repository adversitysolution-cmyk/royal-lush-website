import { useId } from "react";
import { cx } from "../../lib/format";
import { BOOKING_STATUS, EVENT_STATUS, PAYMENT_STATUS, ROOM_STATUS } from "../../lib/status";

export { default as Drawer } from "./Drawer";
export { ToastProvider, useToast } from "./Toast";
export { Ring, AreaChart, BarList } from "./charts";

// ---------- Layout ----------
export function PageHeader({ title, subtitle, eyebrow, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted">{eyebrow}</p>}
        <h1 className="text-[34px] leading-tight text-forest-900">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, subtitle, icon: Icon, actions, className, bodyClassName, children }) {
  return (
    <section className={cx("card", className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 px-5 pt-5">
          <div className="flex items-start gap-3">
            {Icon && (
              <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-forest-50 text-lg text-forest-700" aria-hidden>
                <Icon />
              </span>
            )}
            <div>
              <h2 className="text-xl leading-tight text-forest-900">{title}</h2>
              {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
            </div>
          </div>
          {actions}
        </header>
      )}
      <div className={cx("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

const TONES = {
  neutral: "bg-white",
  green: "bg-st-available-bg/60",
  red: "bg-st-occupied-bg/60",
  blue: "bg-st-confirmed-bg/60",
  amber: "bg-st-cleaning-bg/60",
  grey: "bg-st-blocked-bg/70",
  violet: "bg-st-enquiry-bg/60",
};
const ICON_TONES = {
  neutral: "bg-forest-50 text-forest-700",
  green: "bg-white/80 text-st-available",
  red: "bg-white/80 text-st-occupied",
  blue: "bg-white/80 text-st-confirmed",
  amber: "bg-white/80 text-st-cleaning",
  grey: "bg-white/80 text-st-blocked",
  violet: "bg-white/80 text-st-enquiry",
};

export function StatTile({ icon: Icon, label, value, hint, delta, tone = "neutral", onClick, className }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cx(
        "flex items-center gap-3.5 rounded-2xl border border-line px-4 py-4 text-left",
        TONES[tone],
        onClick && "transition-shadow hover:shadow-[0_8px_24px_-16px_rgba(7,29,20,0.45)]",
        className
      )}
    >
      {Icon && (
        <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl", ICON_TONES[tone])} aria-hidden>
          <Icon />
        </span>
      )}
      <span className="min-w-0">
        <span className="block font-heading text-[28px] leading-none text-ink">{value}</span>
        <span className="mt-1 block text-sm text-muted">{label}</span>
        {(hint || delta) && (
          <span className="mt-0.5 block text-xs text-muted">
            {delta && <span className={cx("font-medium", delta.startsWith("-") ? "text-st-occupied" : "text-st-available")}>{delta.startsWith("-") ? "▼" : "▲"} {delta.replace(/^[-+]/, "")}</span>} {hint}
          </span>
        )}
      </span>
    </Tag>
  );
}

// ---------- Status ----------
const MAPS = { booking: BOOKING_STATUS, room: ROOM_STATUS, event: EVENT_STATUS, payment: PAYMENT_STATUS };

export function StatusChip({ kind = "booking", status, className, children }) {
  const s = MAPS[kind][status] ?? { label: status, chip: "bg-st-blocked-bg text-st-blocked" };
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", s.chip, className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {children ?? s.label}
    </span>
  );
}

export function SampleBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold-light/30 px-2.5 py-1 text-xs font-medium text-copper" title="This build uses generated sample data until the backend is connected.">
      Sample data
    </span>
  );
}

// ---------- Controls ----------
const BTN = {
  primary: "bg-forest-800 text-white hover:bg-forest-900",
  secondary: "border border-line bg-white text-ink hover:border-forest-700/40 hover:bg-forest-50",
  ghost: "text-forest-800 hover:bg-forest-50",
  danger: "border border-st-cancelled/30 bg-white text-st-cancelled hover:bg-st-cancelled-bg",
  gold: "bg-[#b38b4d] text-white hover:bg-[#9b7640]",
};

export function Button({ variant = "secondary", size = "md", icon: Icon, className, children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:opacity-50",
        size === "sm" ? "h-9 px-3 text-sm" : "h-11 px-4 text-[15px]",
        BTN[variant],
        className
      )}
    >
      {Icon && <Icon aria-hidden className="text-[1.1em]" />}
      {children}
    </button>
  );
}

export function IconButton({ label, icon: Icon, className, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} {...props} className={cx("flex h-10 w-10 items-center justify-center rounded-xl text-lg text-forest-800 transition-colors hover:bg-forest-50", className)}>
      <Icon aria-hidden />
    </button>
  );
}

/** Pill toggle like "7 Days | 14 Days | 30 Days". */
export function Segmented({ value, onChange, options, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl border border-line bg-white p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx("h-8 rounded-lg px-3 text-sm font-medium transition-colors", value === o.value ? "bg-forest-800 text-white" : "text-ink hover:bg-forest-50")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Accessible tab list; render the panel yourself based on `value`. */
export function Tabs({ value, onChange, tabs, label, className }) {
  const onKey = (e) => {
    const i = tabs.findIndex((t) => t.value === value);
    if (e.key === "ArrowRight") onChange(tabs[(i + 1) % tabs.length].value);
    if (e.key === "ArrowLeft") onChange(tabs[(i - 1 + tabs.length) % tabs.length].value);
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKey} className={cx("flex flex-wrap gap-1 border-b border-line", className)}>
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={value === t.value}
          tabIndex={value === t.value ? 0 : -1}
          onClick={() => onChange(t.value)}
          className={cx(
            "-mb-px inline-flex h-11 items-center gap-2 border-b-2 px-3.5 text-[15px] transition-colors",
            value === t.value ? "border-forest-700 font-medium text-forest-800" : "border-transparent text-muted hover:text-ink"
          )}
        >
          {t.icon && <t.icon aria-hidden />}
          {t.label}
          {t.count != null && <span className="rounded-full bg-gold-light/50 px-1.5 text-xs text-copper">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

// ---------- Forms ----------
export function Field({ label, hint, error, children, className }) {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  const child = typeof children === "function" ? children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined }) : children;
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {child}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="text-xs text-st-cancelled">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  "h-11 w-full rounded-xl border border-line bg-white px-3 text-[15px] text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 aria-[invalid=true]:border-st-cancelled";

export function Select({ options, className, ...props }) {
  return (
    <select {...props} className={cx(inputClass, "pr-8", className)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

// ---------- Feedback ----------
export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {Icon && <Icon aria-hidden className="text-3xl text-forest-700/60" />}
      <p className="font-heading text-xl text-forest-900">{title}</p>
      {children && <p className="max-w-sm text-sm text-muted">{children}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cx("animate-pulse rounded-xl bg-line/70", className)} aria-hidden />;
}

export function ErrorNote({ error }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded-xl border border-st-cancelled/30 bg-st-cancelled-bg px-3 py-2 text-sm text-st-cancelled">
      <strong className="font-medium">{error.title || "Something went wrong"}.</strong> {error.detail || error.message}
    </p>
  );
}

export function Avatar({ name, size = "md" }) {
  const letters = (name || "?")
    .replace(/^(Mr|Mrs|Ms|Dr)\.?\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return (
    <span className={cx("inline-flex shrink-0 items-center justify-center rounded-full bg-forest-100 font-medium text-forest-800", size === "sm" ? "h-8 w-8 text-xs" : "h-10 w-10 text-sm")} aria-hidden>
      {letters}
    </span>
  );
}

export function Legend({ items }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          <span className={cx("h-3 w-3 rounded-full", i.className)} aria-hidden />
          {i.label}
        </li>
      ))}
    </ul>
  );
}
