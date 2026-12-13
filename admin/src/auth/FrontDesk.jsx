import { useCallback, useEffect, useState } from "react";

import { staffRequest } from "../api/staff";

const HOUSEKEEPING_LABEL = { clean: "Ready", cleaning: "Cleaning", dirty: "Needs cleaning" };
const HOUSEKEEPING_TONE = { clean: "bg-emerald-50 text-emerald-900", cleaning: "bg-amber-50 text-amber-900", dirty: "bg-rose-50 text-rose-900" };

function nights(from, to) {
  return Math.round((new Date(to) - new Date(from)) / 86_400_000);
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
}

function StayRow({ stay, action, busy, onAction }) {
  return (
    <li className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium text-forest-900">{stay.guest.name}</p>
        <p className="text-sm text-muted">
          Room {stay.roomCode} · {stay.roomType} · {nights(stay.checkIn, stay.checkOut)} night{nights(stay.checkIn, stay.checkOut) === 1 ? "" : "s"}
          {stay.checkedInAt && ` · In at ${formatTime(stay.checkedInAt)}`}
        </p>
        <p className="text-sm text-muted">{stay.reference} · {stay.guest.phone}</p>
        {action === "check-out" && (
          <p className="mt-1 text-sm">Balance on record: <span className="font-medium">{stay.amountDue?.formatted ?? "—"}</span></p>
        )}
      </div>
      {action && (
        <button
          type="button"
          disabled={busy}
          onClick={() => onAction(stay, action)}
          className="shrink-0 rounded-lg bg-forest-800 px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {action === "check-in" ? "Check in" : "Check out"}
        </button>
      )}
    </li>
  );
}

function Section({ title, empty, children, count }) {
  return (
    <section className="mt-6">
      <h3 className="font-heading text-xl text-forest-900">{title} <span className="text-base text-muted">({count})</span></h3>
      {count === 0 ? <p className="mt-2 text-sm text-muted">{empty}</p> : <ul className="mt-2 divide-y divide-line">{children}</ul>}
    </section>
  );
}

export default function FrontDesk({ onSessionExpired }) {
  const [board, setBoard] = useState(null);
  const [error, setError] = useState("");
  const [busyRef, setBusyRef] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setBoard(await staffRequest("/frontdesk"));
      setLoadFailed(false);
    } catch (failure) {
      if (failure.status === 401) onSessionExpired();
      else setLoadFailed(true);
    }
  }, [onSessionExpired]);

  useEffect(() => {
    load();
  }, [load]);

  async function runStayAction(stay, action) {
    setBusyRef(stay.reference);
    setError("");
    try {
      await staffRequest(`/frontdesk/stays/${stay.reference}/${action}`, { method: "POST" });
      await load();
    } catch (failure) {
      if (failure.status === 401) onSessionExpired();
      else setError(failure.detail || failure.title || "That could not be done. Try again.");
    } finally {
      setBusyRef("");
    }
  }

  async function setHousekeeping(room, status) {
    setBusyRef(room.code);
    setError("");
    try {
      await staffRequest(`/frontdesk/rooms/${encodeURIComponent(room.code)}/housekeeping`, { method: "POST", body: { status } });
      await load();
    } catch (failure) {
      if (failure.status === 401) onSessionExpired();
      else setError(failure.detail || failure.title || "The room could not be updated.");
    } finally {
      setBusyRef("");
    }
  }

  if (loadFailed) {
    return (
      <section className="mt-6">
        <p role="alert">The front desk is temporarily unavailable.</p>
        <button type="button" className="mt-2 underline" onClick={load}>Try again</button>
      </section>
    );
  }
  if (!board) return <p className="mt-6" role="status">Loading front desk…</p>;

  const ready = board.rooms.filter((room) => room.housekeeping === "clean" && room.status === "active" && !room.occupiedBy).length;
  const dirty = board.rooms.filter((room) => room.housekeeping !== "clean").length;

  return (
    <section className="mt-8 border-t border-line pt-6" aria-labelledby="front-desk-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="front-desk-heading" className="font-heading text-2xl text-forest-900">Front desk</h2>
          <p className="text-sm text-muted">Today, {board.date}. Check-in and check-out are recorded against your name.</p>
        </div>
        <button type="button" onClick={load} className="rounded-lg border border-line px-3 py-2 text-sm">Refresh</button>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-forest-50 p-4 sm:grid-cols-4">
        {[
          ["Arrivals", board.arrivals.length],
          ["In house", board.inHouse.length],
          ["Departures", board.departures.length],
          ["Rooms ready", ready],
        ].map(([label, count]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-xl font-medium text-forest-900">{count}</dd>
          </div>
        ))}
      </dl>

      {error && <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}

      <Section title="Arrivals" count={board.arrivals.length} empty="No arrivals today.">
        {board.arrivals.map((stay) => (
          <StayRow key={stay.reference} stay={stay} action="check-in" busy={busyRef === stay.reference} onAction={runStayAction} />
        ))}
      </Section>

      <Section title="Departures" count={board.departures.length} empty="No departures today.">
        {board.departures.map((stay) => (
          <StayRow key={stay.reference} stay={stay} action="check-out" busy={busyRef === stay.reference} onAction={runStayAction} />
        ))}
      </Section>

      <Section title="In house" count={board.inHouse.length} empty="No guests in house.">
        {board.inHouse.map((stay) => (
          <StayRow key={stay.reference} stay={stay} action="check-out" busy={busyRef === stay.reference} onAction={runStayAction} />
        ))}
      </Section>

      <section className="mt-6">
        <h3 className="font-heading text-xl text-forest-900">Rooms <span className="text-base text-muted">({board.rooms.length}, {dirty} need attention)</span></h3>
        {board.rooms.length === 0 && <p className="mt-2 text-sm text-muted">No rooms have been added yet.</p>}
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {board.rooms.map((room) => (
            <li key={room.code} className="rounded-xl border border-line p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-forest-900">{room.code}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs ${room.status !== "active" ? "bg-stone-200 text-stone-800" : HOUSEKEEPING_TONE[room.housekeeping]}`}>
                  {room.status !== "active" ? "Maintenance" : room.occupiedBy ? "Occupied" : HOUSEKEEPING_LABEL[room.housekeeping]}
                </span>
              </div>
              <p className="text-xs text-muted">{room.roomType}{room.floor ? ` · Floor ${room.floor}` : ""}</p>
              {room.status === "active" && !room.occupiedBy && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {["clean", "cleaning", "dirty"].filter((status) => status !== room.housekeeping).map((status) => (
                    <button
                      key={status}
                      type="button"
                      disabled={busyRef === room.code}
                      onClick={() => setHousekeeping(room, status)}
                      className="rounded border border-line px-2 py-1 text-xs disabled:opacity-50"
                    >
                      Mark {HOUSEKEEPING_LABEL[status].toLowerCase()}
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
