import { HiOutlineCheckCircle, HiOutlineExclamationTriangle, HiOutlineNoSymbol, HiOutlineUserGroup } from "react-icons/hi2";
import { cx, formatMoney, plural } from "../../lib/format";
import { ErrorNote, Segmented, Skeleton, EmptyState, Button } from "../ui";
import { RATE_PLANS } from "./pricing";

function TypeCard({ item, selected, onSelect }) {
  const t = item.roomType;
  const nights = item.nightly.length;
  const rates = item.nightly.map((n) => n.rate);
  const min = Math.min(...rates);
  const max = Math.max(...rates);
  const disabled = !item.bookable;
  return (
    <label
      className={cx(
        "relative flex flex-col overflow-hidden rounded-2xl border bg-white transition-shadow has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest-600",
        selected ? "border-forest-700 ring-2 ring-forest-700/30" : "border-line",
        disabled ? "cursor-not-allowed" : "cursor-pointer hover:shadow-[0_8px_24px_-16px_rgba(7,29,20,0.45)]"
      )}
    >
      <input type="radio" name="roomType" value={t.id} aria-label={`${t.name}, ${formatMoney(item.total)} for ${plural(nights, "night")}${item.bookable ? `, ${plural(item.units.length, "room")} free` : `, not available`}`} checked={selected} disabled={disabled} onChange={() => onSelect(item)} className="sr-only" aria-describedby={`type-${t.id}-desc`} />
      <div className="relative">
        <img src={t.image} alt="" className={cx("h-36 w-full object-cover", disabled && "opacity-60 grayscale")} />
        {selected && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-forest-800 px-2.5 py-1 text-xs font-medium text-white">
            <HiOutlineCheckCircle aria-hidden /> Selected
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4" id={`type-${t.id}-desc`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="font-heading text-xl leading-tight text-forest-900">{t.name}</p>
          {item.bookable ? (
            <span className="whitespace-nowrap rounded-full bg-st-available-bg px-2.5 py-0.5 text-xs font-medium text-st-available">{plural(item.units.length, "room")} free</span>
          ) : (
            <span className="whitespace-nowrap rounded-full bg-st-cancelled-bg px-2.5 py-0.5 text-xs font-medium text-st-cancelled">Not available</span>
          )}
        </div>
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <HiOutlineUserGroup aria-hidden /> Up to {plural(t.maxAdults, "adult")}
          {t.maxChildren > 0 ? ` + ${plural(t.maxChildren, "child", "children")}` : ", no children"}
        </p>
        <p className="text-sm text-ink">
          {min === max ? formatMoney(min) : `${formatMoney(min)}–${formatMoney(max)}`} <span className="text-muted">/ night</span>
        </p>
        <p className="mt-auto text-lg font-medium tabular-nums text-forest-900">
          {formatMoney(item.total)} <span className="text-sm font-normal text-muted">for {plural(nights, "night")}</span>
        </p>
        {!item.bookable && (
          <p className="flex items-start gap-1.5 rounded-xl bg-st-cancelled-bg px-2.5 py-1.5 text-sm text-st-cancelled">
            <HiOutlineNoSymbol aria-hidden className="mt-0.5 shrink-0" />
            <span>
              Why not: {item.reason}
              {item.reason === "Too many guests for this room type" && " — split into two bookings or choose a larger room."}
              {item.reason === "Sold out" && " for at least one of these nights."}
              {item.reason === "Closed to sale" && " by the manager on at least one night."}
            </span>
          </p>
        )}
      </div>
    </label>
  );
}

export default function StepRoom({ avail, sel, setSel, conflict, error }) {
  const { data, loading, error: loadError, reload } = avail;
  const chosen = data?.find((x) => x.roomType.id === sel.typeId);

  if (loading && !data) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-72" />
        ))}
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <ErrorNote error={loadError} />
        <Button onClick={reload}>Try again</Button>
      </div>
    );
  }
  if (!data?.length) return <EmptyState title="No room types found" />;

  return (
    <div className="flex flex-col gap-6">
      {conflict && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-st-hold/30 bg-st-hold-bg px-3 py-2 text-sm text-st-hold">
          <HiOutlineExclamationTriangle aria-hidden className="mt-0.5 shrink-0" />
          <span>
            <strong className="font-medium">{conflict.title}.</strong> {conflict.detail} Availability below is refreshed.
          </span>
        </p>
      )}
      <fieldset className="@container min-w-0">
        <legend className="mb-3 text-sm font-medium text-ink">Room type</legend>
        <div className="grid gap-4 @lg:grid-cols-2 @2xl:grid-cols-3">
          {data.map((item) => (
            <TypeCard key={item.roomType.id} item={item} selected={sel.typeId === item.roomType.id} onSelect={(it) => setSel((s) => ({ ...s, typeId: it.roomType.id, unitId: "" }))} />
          ))}
        </div>
        {error && (
          <p className="mt-2 text-sm text-st-cancelled" role="alert">
            {error}
          </p>
        )}
      </fieldset>

      {chosen && chosen.bookable && (
        <div className="grid gap-6 rounded-2xl bg-page p-4 lg:grid-cols-[minmax(0,1fr)_auto]">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink">Room</legend>
            <div className="flex flex-wrap gap-2">
              {[{ id: "", code: null }, ...chosen.units].map((u) => {
                const on = sel.unitId === u.id;
                return (
                  <label
                    key={u.id || "later"}
                    className={cx(
                      "inline-flex h-10 cursor-pointer items-center rounded-xl border px-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest-600",
                      on ? "border-forest-800 bg-forest-800 text-white" : "border-line bg-white text-ink hover:bg-forest-50"
                    )}
                  >
                    <input type="radio" name="unit" value={u.id} aria-label={u.code ? `Room ${u.code}, floor ${u.floor}` : "Assign later"} checked={on} onChange={() => setSel((s) => ({ ...s, unitId: u.id }))} className="sr-only" />
                    {u.code ? `Room ${u.code} · Floor ${u.floor}` : "Assign later"}
                  </label>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted">"Assign later" still holds one {chosen.roomType.name.toLowerCase()}; the front desk picks a clean room on arrival.</p>
          </fieldset>
          <div>
            <p className="mb-2 text-sm font-medium text-ink">Rate plan</p>
            <Segmented label="Rate plan" value={sel.ratePlan} onChange={(v) => setSel((s) => ({ ...s, ratePlan: v }))} options={RATE_PLANS} />
            <p className="mt-2 text-xs text-muted">Breakfast adds ₹500 per night (shown in the summary).</p>
          </div>
        </div>
      )}
    </div>
  );
}
