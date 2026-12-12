import { useEffect, useState } from "react";
import { staffRequest } from "../api/staff";

const dateLabel = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const propertyDate = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
});
const week = 7;

function todayAtResort() {
  const parts = Object.fromEntries(propertyDate.formatToParts().map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function addDays(date, days) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function CalendarGrid({ rooms, dates }) {
  if (!rooms.length) return <p className="mt-4">No room units have been added.</p>;

  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-line">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Room holds and blocks for seven nights</caption>
        <thead className="bg-forest-50">
          <tr>
            <th scope="col" className="sticky left-0 bg-forest-50 p-2">Room</th>
            {dates.map((date) => (
              <th key={date} scope="col" className="min-w-20 p-2">
                {dateLabel.format(new Date(`${date}T00:00:00Z`))}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rooms.map((room) => (
            <tr key={room.unitCode} className="border-t border-line">
              <th scope="row" className="sticky left-0 min-w-24 bg-white p-2">
                {room.unitCode}<span className="block text-xs font-normal text-muted">{room.roomType}</span>
              </th>
              {dates.map((date) => {
                const entry = room.entries.find(({ from, to }) => from <= date && date < to);
                const status = entry?.kind === "hold"
                  ? "Hold"
                  : entry?.kind === "blocked" ? "Blocked" : room.status === "maintenance" ? "Maintenance" : "—";
                return <td key={date} className={`p-2 ${status === "Hold" ? "bg-amber-50 text-amber-900" : ""}`}>{status}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function StaffCalendar({ onSessionExpired }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(todayAtResort);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const range = new URLSearchParams({ from, to: addDays(from, week) });
    staffRequest(`/admin/calendar?${range}`, { signal: controller.signal })
      .then(({ rooms }) => {
        if (!controller.signal.aborted) setResult({ from, attempt, rooms });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.status === 401) onSessionExpired();
        else setResult({ from, attempt, error: error.status === 404
          ? "The room calendar is unavailable in this environment."
          : "Could not load the room calendar." });
      });
    return () => controller.abort();
  }, [from, attempt, open, onSessionExpired]);

  const current = result?.from === from && result.attempt === attempt ? result : null;
  return (
    <section className="mt-6 border-t border-line pt-5" aria-labelledby="room-calendar-title">
      <h2 id="room-calendar-title" className="font-heading text-xl text-forest-900">Room calendar</h2>
      {!open ? (
        <button type="button" className="mt-2 text-forest-800 underline" onClick={() => setOpen(true)}>View calendar</button>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <button type="button" className="underline" onClick={() => setFrom(addDays(from, -week))}>Previous week</button>
            <button type="button" className="underline" onClick={() => setFrom(addDays(from, week))}>Next week</button>
            <button type="button" className="underline" onClick={() => setAttempt((value) => value + 1)}>Refresh</button>
          </div>
          {!current && <p className="mt-3" role="status">Loading calendar…</p>}
          {current?.error && <p className="mt-3" role="alert">{current.error}</p>}
          {current?.rooms && <CalendarGrid rooms={current.rooms} dates={Array.from({ length: week }, (_, index) => addDays(from, index))} />}
        </>
      )}
    </section>
  );
}
