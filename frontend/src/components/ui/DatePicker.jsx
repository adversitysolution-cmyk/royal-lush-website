import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi";
import { PiCalendarBlank } from "react-icons/pi";

/**
 * The one calendar used across the website. Values are YYYY-MM-DD strings.
 * The calendar opens on the top layer of the page (a portal), so no section can hide it.
 * Days before `min` (default: today) are unavailable. Escape or a click outside closes it.
 */

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const PANEL_HEIGHT = 360;

const pad = (n) => String(n).padStart(2, "0");
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromISO = (s) => {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const formatLong = (s) => {
  const d = fromISO(s);
  return d ? d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "";
};

/** Month grid with weeks starting on Monday. */
function monthCells(view) {
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: offset + days }, (_, i) =>
    i < offset ? null : new Date(view.getFullYear(), view.getMonth(), i - offset + 1)
  );
  while (cells.length % 7) cells.push(null);
  return cells;
}

export default function DatePicker({ label, value, onChange, min, required = false, placeholder = "Select date", id: idProp }) {
  const reactId = useId();
  const id = idProp ?? reactId;
  const [open, setOpen] = useState(false);
  const [today] = useState(() => new Date());
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const minDate = min ? fromISO(min) : startOfToday;
  const selected = fromISO(value);
  const [view, setView] = useState(() => selected ?? today);
  const [position, setPosition] = useState(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  // Place the calendar under the field, or above it when there isn't room below.
  const place = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const roomBelow = window.innerHeight - rect.bottom;
    const above = roomBelow < PANEL_HEIGHT && rect.top > PANEL_HEIGHT;
    setPosition({
      left: Math.max(12, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 320) - 12)),
      width: Math.max(rect.width, 320),
      top: above ? rect.top - PANEL_HEIGHT - 8 : rect.bottom + 8,
    });
  };

  useLayoutEffect(() => {
    if (open) place();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e) => {
      if (!panelRef.current?.contains(e.target) && !triggerRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = (d) => {
    onChange(toISO(d));
    setOpen(false);
    triggerRef.current?.focus();
  };

  const monthLabel = view.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const canGoBack = new Date(view.getFullYear(), view.getMonth(), 0) >= minDate;

  const panel = open && position && (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={`${label} calendar`}
      style={{ top: position.top, left: position.left, width: position.width }}
      className="fixed z-[100] rounded-2xl border border-brand-border bg-white p-4 shadow-[0_20px_50px_rgba(4,28,0,0.18)]"
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          disabled={!canGoBack}
          onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
          className="flex h-10 w-10 items-center justify-center rounded-full text-brand-heading transition-colors hover:bg-brand-cream disabled:opacity-30"
        >
          <HiChevronLeft aria-hidden />
        </button>
        <p className="font-heading text-lg text-brand-heading" aria-live="polite">{monthLabel}</p>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
          className="flex h-10 w-10 items-center justify-center rounded-full text-brand-heading transition-colors hover:bg-brand-cream"
        >
          <HiChevronRight aria-hidden />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 text-center text-xs font-semibold uppercase text-brand-text/60">
        {WEEKDAYS.map((w) => <span key={w} className="py-1">{w}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {monthCells(view).map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const disabled = d < minDate;
          const isSelected = selected && toISO(d) === value;
          const isToday = toISO(d) === toISO(today);
          return (
            <button
              key={toISO(d)}
              type="button"
              disabled={disabled}
              onClick={() => pick(d)}
              aria-label={d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              aria-pressed={isSelected}
              className={[
                "h-10 rounded-full text-sm transition-colors",
                disabled
                  ? "cursor-not-allowed text-brand-text/25 line-through"
                  : "text-brand-text hover:bg-brand-cream",
                isSelected ? "bg-brand-dark font-semibold text-white hover:bg-brand-dark" : "",
                isToday && !isSelected ? "ring-1 ring-brand-heading/40" : "",
              ].join(" ")}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div>
      <span id={`${id}-label`} className="mb-2 block text-sm font-semibold uppercase tracking-[0.06em] text-brand-heading">
        {label}{required && <span aria-hidden> *</span>}
      </span>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => {
          setView(selected ?? today);
          setOpen((o) => !o);
        }}
        className="flex h-14 w-full items-center justify-between gap-3 rounded-2xl border border-brand-border bg-brand-field px-5 text-left text-base text-brand-text transition-colors hover:border-brand-heading focus-visible:border-brand-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-heading/25"
      >
        <span id={`${id}-value`} className={selected ? "text-brand-text" : "text-brand-text/50"}>
          {selected ? formatLong(value) : placeholder}
        </span>
        <PiCalendarBlank aria-hidden className="shrink-0 text-xl text-brand-heading" />
      </button>
      {panel && createPortal(panel, document.body)}
    </div>
  );
}
