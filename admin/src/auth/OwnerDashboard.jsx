import { useEffect, useState } from "react";

import { staffRequest } from "../api/staff";

const FOREST = "#185936";
const SAGE = "#8fb69a";
const COPPER = "#c97a4f";
const MIST = "#e7ece6";

function Ring({ percent, label }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 120 120" className="h-24 w-24 shrink-0" role="img" aria-label={`${percent}% ${label}`}>
        <circle cx="60" cy="60" r={r} fill="none" stroke={MIST} strokeWidth="12" />
        <circle
          cx="60" cy="60" r={r} fill="none" stroke={FOREST} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${(percent / 100) * c} ${c}`} transform="rotate(-90 60 60)"
        />
        <text x="60" y="66" textAnchor="middle" className="fill-forest-900 text-[22px] font-medium">{percent}%</text>
      </svg>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

function Kpi({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-heading text-4xl text-forest-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function TrendChart({ points }) {
  const w = 560, h = 200, pad = 28;
  const max = 100;
  const xs = points.map((_, i) => pad + (i * (w - 2 * pad)) / Math.max(points.length - 1, 1));
  const ys = points.map((p) => h - pad - (p.occupancyPercent / max) * (h - 2 * pad));
  const line = points.map((_, i) => `${i === 0 ? "M" : "L"}${xs[i]},${ys[i]}`).join(" ");
  const area = `${line} L${xs.at(-1)},${h - pad} L${xs[0]},${h - pad} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Occupancy over the last seven days">
      {[0, 50, 100].map((g) => (
        <g key={g}>
          <line x1={pad} x2={w - pad} y1={h - pad - (g / max) * (h - 2 * pad)} y2={h - pad - (g / max) * (h - 2 * pad)} stroke={MIST} />
          <text x={pad - 6} y={h - pad - (g / max) * (h - 2 * pad) + 4} textAnchor="end" className="fill-muted text-[11px]">{g}%</text>
        </g>
      ))}
      <path d={area} fill={SAGE} opacity="0.25" />
      <path d={line} fill="none" stroke={FOREST} strokeWidth="2.5" />
      {points.map((p, i) => (
        <g key={p.date}>
          <circle cx={xs[i]} cy={ys[i]} r="4" fill="white" stroke={FOREST} strokeWidth="2" />
          <text x={xs[i]} y={ys[i] - 10} textAnchor="middle" className="fill-forest-900 text-[11px]">{p.occupancyPercent}%</text>
          <text x={xs[i]} y={h - 6} textAnchor="middle" className="fill-muted text-[11px]">
            {new Date(p.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Donut({ segments }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = 52, c = 2 * Math.PI * r;
  // Each segment starts where the previous one ended.
  const arcs = segments.reduce((acc, s) => {
    const prev = acc.at(-1);
    const start = prev ? prev.start + prev.len : 0;
    return [...acc, { ...s, start, len: (s.value / total) * c }];
  }, []);
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 140 140" className="h-40 w-40 shrink-0" role="img" aria-label="Room status today">
        <circle cx="70" cy="70" r={r} fill="none" stroke={MIST} strokeWidth="18" />
        {arcs.map((a) => (
          <circle key={a.label} cx="70" cy="70" r={r} fill="none" stroke={a.color} strokeWidth="18"
            strokeDasharray={`${a.len} ${c}`} strokeDashoffset={-a.start} transform="rotate(-90 70 70)" />
        ))}
      </svg>
      <ul className="space-y-2 text-sm">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: s.color }} aria-hidden />
            <span className="text-muted">{s.label}</span>
            <span className="ml-auto pl-6 font-medium text-forest-900">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StayList({ title, empty, stays }) {
  return (
    <section>
      <h3 className="font-heading text-xl text-forest-900">{title} <span className="text-base text-muted">({stays.length})</span></h3>
      {stays.length === 0 ? <p className="mt-2 text-sm text-muted">{empty}</p> : (
        <ul className="mt-2 divide-y divide-line">
          {stays.map((s) => (
            <li key={s.reference} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="font-medium text-forest-900">{s.guest.name}</span>
              <span className="text-muted">Room {s.roomCode} · {s.roomType}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function OwnerDashboard({ user, onSessionExpired }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    staffRequest("/admin/dashboard/owner")
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => {
        if (cancelled) return;
        if (e.status === 401) onSessionExpired();
        else setFailed(true);
      });
    return () => { cancelled = true; };
  }, [onSessionExpired]);

  if (failed) return <p role="alert" className="mt-6">The owner dashboard is temporarily unavailable.</p>;
  if (!data) return <p role="status" className="mt-6">Loading dashboard…</p>;

  const t = data.totals;
  const today = new Date(data.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const segments = [
    { label: "Booked", value: t.booked, color: FOREST },
    { label: "On hold", value: t.held, color: COPPER },
    { label: "Available", value: t.available, color: SAGE },
    { label: "Maintenance", value: t.maintenance, color: "#9aa39c" },
  ];

  return (
    <section className="mt-8 border-t border-line pt-6" aria-labelledby="owner-dashboard-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Welcome back, {user.name}</p>
          <h2 id="owner-dashboard-heading" className="font-heading text-3xl text-forest-900">The Royal Lush</h2>
        </div>
        <p className="text-sm text-muted">{today}</p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Total rooms" value={t.rooms} hint={`${t.maintenance} under maintenance`} />
        <div className="flex items-center justify-center rounded-2xl border border-line bg-white p-5">
          <Ring percent={t.occupancyPercent} label="Occupancy today" />
        </div>
        <Kpi label="Arrivals today" value={t.arrivals} hint={`${t.inHouse} guests in house`} />
        <Kpi label="Departures today" value={t.departures} hint={`${t.holdsAwaitingConfirmation} holds awaiting confirmation`} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-line bg-white p-5">
          <h3 className="font-heading text-xl text-forest-900">Occupancy, last 7 days</h3>
          <div className="mt-3"><TrendChart points={data.trend} /></div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <h3 className="font-heading text-xl text-forest-900">Rooms today</h3>
          <div className="mt-4"><Donut segments={segments} /></div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-white p-5">
          <h3 className="font-heading text-xl text-forest-900">Room availability by type</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted">
                <tr><th className="py-2 font-medium">Type</th><th className="py-2 font-medium">Rooms</th><th className="py-2 font-medium">Booked</th><th className="py-2 font-medium">Available</th><th className="py-2 font-medium">Occupancy</th></tr>
              </thead>
              <tbody>
                {data.roomTypes.map((rt) => (
                  <tr key={rt.name} className="border-t border-line">
                    <td className="py-3 font-medium text-forest-900">{rt.name}</td>
                    <td className="py-3">{rt.total}</td>
                    <td className="py-3">{rt.booked}</td>
                    <td className="py-3">{rt.available}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-[#e7ece6]">
                          <div className="h-full rounded-full bg-forest-700" style={{ width: `${rt.occupancyPercent}%` }} />
                        </div>
                        <span>{rt.occupancyPercent}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <h3 className="font-heading text-xl text-forest-900">Revenue</h3>
          <p className="mt-3 text-sm text-muted">
            Room payments are not recorded in the system yet, so revenue cannot be shown. It will appear here once payments
            are recorded for rooms.
          </p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <StayList title="Arrivals" empty="No arrivals today." stays={data.arrivals} />
            <StayList title="Departures" empty="No departures today." stays={data.departures} />
          </div>
        </div>
      </div>
    </section>
  );
}
