import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";
import { cx, formatMoney } from "../../lib/format";

export function Pagination({ paged, label = "results" }) {
  if (!paged.total) return null;
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-muted">
      <p aria-live="polite">
        Showing <span className="font-medium text-ink">{paged.from}–{paged.to}</span> of <span className="font-medium text-ink">{paged.total}</span> {label}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => paged.setPage(paged.page - 1)}
          disabled={paged.page <= 1}
          aria-label="Previous page"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-ink hover:bg-forest-50 disabled:opacity-40"
        >
          <HiChevronLeft aria-hidden />
        </button>
        <span className="px-2 text-ink">
          Page {paged.page} of {paged.pages}
        </span>
        <button
          type="button"
          onClick={() => paged.setPage(paged.page + 1)}
          disabled={paged.page >= paged.pages}
          aria-label="Next page"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-ink hover:bg-forest-50 disabled:opacity-40"
        >
          <HiChevronRight aria-hidden />
        </button>
      </div>
    </nav>
  );
}

/** Amount with sign colouring: refunds are negative. */
export function Amount({ value, className }) {
  return <span className={cx("font-medium tabular-nums", value < 0 ? "text-st-cancelled" : "text-ink", className)}>{value < 0 ? `−${formatMoney(-value)}` : formatMoney(value)}</span>;
}

/** Clickable reference: opens the booking drawer for room references. */
export function RefButton({ reference, onOpen }) {
  if (reference.startsWith("RL-") && onOpen) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpen(reference);
        }}
        className="rounded font-medium text-forest-700 underline-offset-2 hover:underline"
      >
        {reference}
      </button>
    );
  }
  return <span className="font-medium text-ink">{reference}</span>;
}

