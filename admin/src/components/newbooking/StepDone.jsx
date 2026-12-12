import { Link } from "react-router-dom";
import { HiCheckBadge, HiOutlineArrowTopRightOnSquare, HiOutlinePlus, HiOutlineEnvelope } from "react-icons/hi2";
import { formatFullDate } from "../../lib/dates";
import { formatMoney, plural } from "../../lib/format";
import { Button, StatusChip } from "../ui";

export default function StepDone({ booking, onAnother }) {
  return (
    <div className="flex flex-col items-center gap-4 py-4 text-center">
      <HiCheckBadge aria-hidden className="text-6xl text-st-available" />
      <div>
        <p className="text-sm uppercase tracking-[0.12em] text-muted">Booking reference</p>
        <p className="font-heading text-[40px] leading-tight text-forest-900">{booking.reference}</p>
        <StatusChip status={booking.status} className="mt-1" />
      </div>
      <p className="max-w-md text-[15px] text-ink">
        {booking.guest.name} · {booking.roomType.name}
        {booking.unit ? `, room ${booking.unit.code}` : " (room assigned at check-in)"}
        <br />
        {formatFullDate(booking.checkIn)} → {formatFullDate(booking.checkOut)} · {plural(booking.nights, "night")}
      </p>
      <dl className="grid w-full max-w-md grid-cols-3 gap-2 rounded-2xl bg-page p-3 text-sm">
        <div>
          <dt className="text-muted">Total</dt>
          <dd className="font-medium tabular-nums">{formatMoney(booking.total)}</dd>
        </div>
        <div>
          <dt className="text-muted">Paid</dt>
          <dd className="font-medium tabular-nums">{formatMoney(booking.amountPaid)}</dd>
        </div>
        <div>
          <dt className="text-muted">Balance</dt>
          <dd className="font-medium tabular-nums">{formatMoney(booking.balance)}</dd>
        </div>
      </dl>
      <p className="flex max-w-md items-start gap-2 text-left text-sm text-muted">
        <HiOutlineEnvelope aria-hidden className="mt-0.5 shrink-0 text-forest-700" />
        <span>
          Confirmation email queued to <span className="[overflow-wrap:anywhere] text-ink">{booking.guest.email}</span>. (In this sample build no email is actually sent.)
        </span>
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Link to={`/bookings/${booking.reference}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-forest-800 px-4 text-[15px] font-medium text-white hover:bg-forest-900">
          Open booking <HiOutlineArrowTopRightOnSquare aria-hidden />
        </Link>
        <Button icon={HiOutlinePlus} onClick={onAnother}>
          Create another
        </Button>
      </div>
    </div>
  );
}
