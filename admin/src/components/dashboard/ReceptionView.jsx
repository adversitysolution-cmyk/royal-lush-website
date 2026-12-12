// Reception (front desk) dashboard.
import { useMemo } from "react";
import {
  HiOutlineBriefcase,
  HiOutlineArrowRightOnRectangle,
  HiOutlineCheckBadge,
  HiOutlineUserGroup,
  HiOutlinePlus,
  HiOutlineKey,
  HiOutlineBuildingOffice2,
  HiOutlineBolt,
  HiOutlineCurrencyRupee,
} from "react-icons/hi2";
import { listRooms } from "../../api";
import { useApi } from "../../api/useApi";
import { Card, StatTile, Skeleton } from "../ui";
import { formatMoney, plural } from "../../lib/format";
import { ButtonLink, StayTable, ViewAll, TileSkeletons, ListSkeleton } from "./parts";
import { arrivalStatus, departureStatus, byWorkFirst, byDepartureWork } from "./stays";

export function ReceptionSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading dashboard">
      <TileSkeletons count={4} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2"><ListSkeleton rows={6} /></div>
        <Skeleton className="h-[300px] rounded-[18px]" />
      </div>
    </div>
  );
}

export default function ReceptionView({ d, departures, isToday, onOpen }) {
  const { data: rooms } = useApi(() => listRooms(), []);
  const roomsById = useMemo(() => new Map((rooms ?? []).map((r) => [r.id, r])), [rooms]);
  const arrivals = [...d.arrivals].sort(byWorkFirst);
  const deps = [...departures].sort(byDepartureWork);
  const arrived = arrivals.filter((b) => b.status === "checked_in").length;
  const departed = deps.filter((b) => b.status === "checked_out").length;
  const ready = isToday ? arrivals.filter((b) => arrivalStatus(b, roomsById).label === "Room ready").length : 0;
  const balanceDue = [...arrivals, ...deps].filter((b) => b.balance > 0 && b.status !== "checked_out");
  const dueTotal = balanceDue.reduce((s, b) => s + b.balance, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={HiOutlineBriefcase} tone="blue" label="Arrivals" value={arrivals.length} hint={`${arrived} arrived · ${arrivals.length - arrived} to come`} />
        <StatTile icon={HiOutlineArrowRightOnRectangle} tone="amber" label="Departures" value={deps.length} hint={`${departed} checked out · ${deps.length - departed} due`} />
        <StatTile icon={HiOutlineCheckBadge} tone="green" label="Rooms ready" value={d.roomsReady} hint="Inspected and free to assign" />
        <StatTile icon={HiOutlineUserGroup} tone="neutral" label="In-house rooms" value={d.rooms.occupied} hint={`of ${d.rooms.total} rooms tonight`} />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <Card
            title={`Today's Arrivals (${arrivals.length})`}
            subtitle={isToday ? `${ready} with a room ready · select a guest to open the booking` : "Select a guest to open the booking"}
            icon={HiOutlineUserGroup}
            className="h-full"
            actions={<ViewAll to="/front-desk">Check-in</ViewAll>}
          >
            {rooms || !isToday ? (
              <StayTable
                caption="Today's arrivals with check-in status"
                bookings={arrivals}
                onOpen={onOpen}
                status={(b) => arrivalStatus(b, isToday ? roomsById : null)}
                showBalance
                empty={{ title: "No arrivals", body: "No guests are due to check in on this date." }}
              />
            ) : (
              <ListSkeleton rows={5} />
            )}
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Card title="Quick Actions" icon={HiOutlineBolt}>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 xl:grid-cols-1">
              <ButtonLink to="/bookings/new" variant="primary" icon={HiOutlinePlus} className="justify-start">
                New booking
              </ButtonLink>
              <ButtonLink to="/front-desk" icon={HiOutlineKey} className="justify-start">
                Check-in / Check-out
              </ButtonLink>
              <ButtonLink to="/rooms" icon={HiOutlineBuildingOffice2} className="justify-start">
                Room status
              </ButtonLink>
            </div>
          </Card>
          <Card title="Balances to Collect" subtitle={balanceDue.length ? `${plural(balanceDue.length, "guest")} · ${formatMoney(dueTotal)}` : "Nothing outstanding"} icon={HiOutlineCurrencyRupee} className="flex-1">
            {balanceDue.length ? (
              <ul className="divide-y divide-line">
                {balanceDue.slice(0, 5).map((b) => (
                  <li key={b.reference}>
                    <button type="button" onClick={() => onOpen(b.reference)} className="flex w-full items-center justify-between gap-3 rounded-lg py-2.5 text-left hover:bg-forest-50/70">
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-medium text-ink">{b.guest?.name}</span>
                        <span className="block text-xs text-muted">
                          {b.unit ? `Room ${b.unit.code}` : b.roomType?.name} · {b.checkIn === d.date ? "arriving" : "departing"}
                        </span>
                      </span>
                      <span className="font-medium tabular-nums text-st-occupied">{formatMoney(b.balance)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">All of today's arrivals and departures are paid up.</p>
            )}
          </Card>
        </div>
      </div>

      <Card title={`Today's Departures (${deps.length})`} subtitle="Settle balances before check-out; rooms then go to housekeeping" icon={HiOutlineArrowRightOnRectangle} actions={<ViewAll to="/front-desk">Check-out</ViewAll>}>
        <StayTable caption="Today's departures" bookings={deps} onOpen={onOpen} status={departureStatus} showBalance empty={{ title: "No departures", body: "No guests are due to check out on this date." }} />
      </Card>
    </div>
  );
}
