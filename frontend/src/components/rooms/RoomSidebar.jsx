import DatePicker from "../ui/DatePicker";
import { useId, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { liveRoomSearch, roomSearchPath } from "../../lib/roomBooking";
import {
  PiUserCircle,
  PiUsers,
  PiBed,
  PiSquaresFour,
  PiMapPin,
  PiPhone,
  PiEnvelopeSimple,
} from "react-icons/pi";
import { PRIMARY_PHONE, CONTACT } from "../../data/contact";
import Button from "../ui/Button";

const widget = "rounded-2xl bg-brand-cream p-6 sm:p-[30px]";
const widgetTitle = "font-body! text-xl font-medium uppercase leading-6 text-brand-heading";
const field =
  "h-14 w-full rounded-xl border border-brand-border bg-white px-[18px] text-lg text-brand-text outline-none transition-colors placeholder:text-brand-text/80 focus-visible:border-brand-heading focus-visible:ring-2 focus-visible:ring-brand-heading/25";
const label = "mb-[5px] block text-lg leading-[30px] text-brand-heading";

/** Room facts from the room's own data: who it sleeps, the bed, and what is included. */
function AtAGlance({ room }) {
  const maxGuests = (room.maxAdults ?? 0) + (room.maxChildren ?? 0);
  const facts = [
    { Icon: PiUserCircle, label: "Guests", value: room.maxChildren ? `Up to ${room.maxAdults} adults and ${room.maxChildren} child` : `Up to ${room.maxAdults} ${room.maxAdults === 1 ? "guest" : "adults"}` },
    { Icon: PiUsers, label: "Maximum guests", value: `${maxGuests}` },
    ...(room.bedType ? [{ Icon: PiBed, label: "Bed", value: room.bedType }] : []),
    ...(room.included?.length ? [{ Icon: PiSquaresFour, label: "Included", value: `${room.included.length} items in this room package` }] : []),
  ];
  return (
    <section className={widget} aria-labelledby="room-glance">
      <h2 id="room-glance" className={widgetTitle}>At a glance</h2>
      <dl className="mt-5 space-y-5">
        {facts.map(({ Icon, label: l, value }) => (
          <div key={l} className="flex gap-4">
            <Icon aria-hidden className="mt-0.5 shrink-0 text-2xl text-brand-heading" />
            <div>
              <dt className="text-sm uppercase tracking-[0.06em] text-brand-text/70">{l}</dt>
              <dd className="mt-0.5 text-lg text-brand-text">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}

function ReservationForm({ room }) {
  const navigate = useNavigate();
  const id = useId();
  const [form, setForm] = useState({ checkIn: "", checkOut: "", adults: "1", children: "0" });
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const onSubmit = (e) => {
    e.preventDefault();
    if (liveRoomSearch) {
      navigate(roomSearchPath({ ...form, roomType: room.slug }));
      return;
    }
    alert(
      `Checking availability for ${room.name}:\nCheck-in: ${form.checkIn || "—"}\nCheck-out: ${form.checkOut || "—"}\nAdults: ${form.adults}${room.maxChildren > 0 ? `\nChildren: ${form.children}` : ""}`
    );
  };
  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const selectBg =
    "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23555e63%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:12px] bg-[right_18px_center] bg-no-repeat pr-10 font-medium text-brand-heading";

  return (
    <form id="booking-form" onSubmit={onSubmit} className={`${widget} scroll-mt-32`}>
      <h2 className="font-body! text-xl font-medium leading-6 text-brand-heading">Reservation Form</h2>
      <div className="mt-[26px] flex flex-col gap-5">
        <DatePicker
          id={`${id}-in`}
          label="Check-in date"
          required
          value={form.checkIn}
          onChange={(checkIn) => setForm((f) => ({ ...f, checkIn, checkOut: f.checkOut && f.checkOut <= checkIn ? "" : f.checkOut }))}
        />
        <DatePicker
          id={`${id}-out`}
          label="Check-out date"
          required
          value={form.checkOut}
          min={form.checkIn || undefined}
          onChange={(checkOut) => setForm((f) => ({ ...f, checkOut }))}
        />
        <div>
          <label htmlFor={`${id}-ad`} className={label}>
            Adults
          </label>
          <select id={`${id}-ad`} value={form.adults} onChange={update("adults")} className={`${field} ${selectBg}`}>
            {range(1, room.maxAdults).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        {room.maxChildren > 0 && (
          <div>
            <label htmlFor={`${id}-ch`} className={label}>
              Children {!liveRoomSearch && <span className="text-brand-text">(below 10 years)</span>}
            </label>
            <select id={`${id}-ch`} value={form.children} onChange={update("children")} className={`${field} ${selectBg}`}>
              {range(0, room.maxChildren).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        )}
        <Button type="submit" block>Check availability</Button>
      </div>
    </form>
  );
}

export default function RoomSidebar({ room }) {
  return (
    <div className="flex flex-col gap-6">
      <AtAGlance room={room} />

      <section className={widget} aria-labelledby="room-price">
        <h2 id="room-price" className={widgetTitle}>Price</h2>
        <p className="mt-4 text-lg text-brand-text">Starting from</p>
        <p className="font-heading text-4xl text-brand-heading">
          {room.priceLabel} <span className="font-body text-lg text-brand-text">per night</span>
        </p>
        <p className="mt-3 text-base leading-7 text-brand-text">The final rate depends on your dates and availability.</p>
      </section>

      {liveRoomSearch ? (
        <ReservationForm room={room} />
      ) : (
        <section id="booking-form" className={`${widget} scroll-mt-32`} aria-labelledby="room-book">
          <h2 id="room-book" className={widgetTitle}>Book this room</h2>
          <p className="mt-4 text-base leading-7 text-brand-text">
            Tell us your dates and number of guests. We will check availability and confirm your booking by email.
          </p>
          <Button as={Link} to="/contact" block className="mt-6">Enquire about this room</Button>
        </section>
      )}

      <section className={widget} aria-labelledby="room-notes">
        <h2 id="room-notes" className={widgetTitle}>Good to know</h2>
        <ul className="mt-4 space-y-3 text-base leading-7 text-brand-text">
          <li>Check-in and check-out times are shared in your booking confirmation.</li>
          <li>Bookings are subject to availability and confirmation by the resort.</li>
          <li>
            Read our <Link to="/terms-conditions" className="font-medium text-brand-heading underline underline-offset-4">Terms &amp; Conditions</Link>{" "}
            and <Link to="/faq" className="font-medium text-brand-heading underline underline-offset-4">FAQ</Link>.
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-brand-border bg-white p-6 sm:p-[30px]" aria-labelledby="room-contact">
        <h2 id="room-contact" className={widgetTitle}>Talk to our team</h2>
        <ul className="mt-5 space-y-4">
          <li>
            <a href={`tel:${PRIMARY_PHONE.tel}`} className="flex items-center gap-3 text-lg text-brand-heading hover:underline">
              <PiPhone aria-hidden className="text-xl" /> {PRIMARY_PHONE.display}
            </a>
          </li>
          <li>
            <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-3 break-all text-lg text-brand-heading hover:underline">
              <PiEnvelopeSimple aria-hidden className="shrink-0 text-xl" /> {CONTACT.email}
            </a>
          </li>
          <li className="flex items-start gap-3 text-base text-brand-text">
            <PiMapPin aria-hidden className="mt-1 shrink-0 text-xl" />
            <span>{CONTACT.hours.join(" · ")}</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
