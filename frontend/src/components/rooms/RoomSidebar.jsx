import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { liveRoomSearch, roomSearchPath } from "../../lib/roomBooking";
import {
  PiUserCircle,
  PiUsers,
  PiBuildings,
  PiMountains,
  PiBed,
  PiSquaresFour,
  PiStairs,
  PiBathtub,
  PiMapPin,
  PiUser,
  PiPhone,
  PiEnvelopeSimple,
} from "react-icons/pi";
import { HiArrowUpRight } from "react-icons/hi2";
import { RollText, SwapIcon } from "../ui/ButtonParts";

const attrIcons = {
  adults: PiUserCircle,
  children: PiUsers,
  guests: PiUsers,
  amenities: PiBuildings,
  view: PiMountains,
  bed: PiBed,
  categories: PiSquaresFour,
  bedrooms: PiStairs,
  bathrooms: PiBathtub,
  location: PiMapPin,
};

const widget = "rounded-2xl bg-brand-cream p-6 sm:p-[30px]";
const widgetTitle = "font-body! text-xl font-medium uppercase leading-6 text-brand-heading";
const field =
  "h-14 w-full rounded-xl border border-brand-border bg-white px-[18px] text-lg text-brand-text outline-none transition-colors placeholder:text-brand-text/80 focus-visible:border-brand-heading focus-visible:ring-2 focus-visible:ring-brand-heading/25";
const label = "mb-[5px] block text-lg leading-[30px] text-brand-heading";

function Attributes({ room }) {
  return (
    <div className={`${widget} pb-[5px] sm:pb-[5px]`}>
      <h2 className="sr-only">Room details</h2>
      <ul>
        {room.attributes.map((a) => {
          const Icon = attrIcons[a.key] || PiSquaresFour;
          const value = a.key === "amenities" ? room.amenities.join(", ") : a.value;
          return (
            <li key={a.key} className="relative mb-6 pl-[35px] text-lg leading-[30px] text-brand-text">
              <Icon aria-hidden className="absolute left-0 top-[5px] text-xl text-brand-dark" />
              <span className="text-brand-heading">{a.label || "Amenities"}:</span> {value}
            </li>
          );
        })}
      </ul>
    </div>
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
        <div>
          <label htmlFor={`${id}-in`} className={label}>
            Check-in Date <abbr title="required" className="text-brand-dark no-underline">*</abbr>
          </label>
          <input id={`${id}-in`} type="date" required value={form.checkIn} onChange={update("checkIn")} className={field} />
        </div>
        <div>
          <label htmlFor={`${id}-out`} className={label}>
            Check-out Date <abbr title="required" className="text-brand-dark no-underline">*</abbr>
          </label>
          <input
            id={`${id}-out`}
            type="date"
            required
            min={form.checkIn || undefined}
            value={form.checkOut}
            onChange={update("checkOut")}
            className={field}
          />
        </div>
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
        <button
          type="submit"
          className="btn-cta h-14 w-full rounded-full bg-brand-dark px-[22px] text-lg text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
        >
          <RollText>Check Availability</RollText>
        </button>
      </div>
    </form>
  );
}

function ContactForm({ room }) {
  const id = useId();
  const [form, setForm] = useState({ name: "", phone: "", email: "", message: "" });
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const onSubmit = (e) => {
    e.preventDefault();
    alert(
      `Message about ${room.name}:\nName: ${form.name || "—"}\nPhone: ${form.phone || "—"}\nEmail: ${form.email || "—"}\nMessage: ${form.message || "—"}`
    );
  };
  const inputs = [
    { key: "name", type: "text", ph: "Enter your name", lbl: "Your name", Icon: PiUser, ac: "name" },
    { key: "phone", type: "tel", ph: "Phone Number", lbl: "Phone number", Icon: PiPhone, ac: "tel" },
    { key: "email", type: "email", ph: "Enter your email", lbl: "Email address", Icon: PiEnvelopeSimple, ac: "email" },
  ];
  return (
    <form onSubmit={onSubmit} className={widget}>
      <h2 className={widgetTitle}>Let&apos;s Connect With Us</h2>
      <div className="mt-[26px] flex flex-col gap-3">
        {inputs.map(({ key, type, ph, lbl, Icon, ac }) => (
          <div key={key} className="relative">
            <label htmlFor={`${id}-${key}`} className="sr-only">
              {lbl}
            </label>
            <Icon aria-hidden className="pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 text-xl text-brand-text/70" />
            <input
              id={`${id}-${key}`}
              type={type}
              autoComplete={ac}
              required={key !== "phone"}
              placeholder={ph}
              value={form[key]}
              onChange={update(key)}
              className={`${field} pl-[60px]`}
            />
          </div>
        ))}
        <div>
          <label htmlFor={`${id}-msg`} className="sr-only">
            Your message
          </label>
          <textarea
            id={`${id}-msg`}
            rows={4}
            placeholder="Write your message . . ."
            value={form.message}
            onChange={update("message")}
            className={`${field} h-[170px] resize-y px-6 py-[25px]`}
          />
        </div>
        <button
          type="submit"
          className="btn-cta group mb-[26px] mt-2 inline-flex h-14 w-fit items-center gap-3 rounded-full bg-brand-dark pl-8 pr-2 text-lg font-medium uppercase text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
        >
          <RollText>Send Message Now</RollText>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-dark">
            <SwapIcon icon={HiArrowUpRight} diagonal />
          </span>
        </button>
      </div>
    </form>
  );
}

export default function RoomSidebar({ room, catalogueOnly = false }) {
  const info = [
    { Icon: PiPhone, label: "Customer Support", value: "+91 91539 89089", href: "tel:+919153989089" },
    { Icon: PiEnvelopeSimple, label: "Need Live Support?", value: "royallushresort@gmail.com", href: "mailto:royallushresort@gmail.com" },
  ];
  return (
    <div className="flex flex-col gap-10">
      <Attributes room={room} />

      <div className={widget}>
        <p className="text-lg capitalize leading-10 text-brand-text">
          Prices start at: <span className="font-heading text-2xl text-brand-dark">{room.priceLabel ?? `₹${room.price}`}</span>{" "}
          /per night
        </p>
      </div>

      {catalogueOnly ? (
        liveRoomSearch
          ? <ReservationForm room={room} />
          : <p id="booking-form" className={`${widget} scroll-mt-32`}>Contact the resort to check availability for this room.</p>
      ) : (
        <>
          <ReservationForm room={room} />
          <ContactForm room={room} />
        </>
      )}

      <ul className="-mt-[1px] flex flex-col gap-[17px]">
        {info.map(({ Icon, label: l, value, href }) => (
          <li key={l} className="flex items-center gap-4 rounded-2xl bg-brand-cream p-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-white text-xl text-brand-heading">
              <Icon aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-base leading-[27px] text-brand-text">{l}</span>
              <a href={href} className="block break-words text-lg leading-[29px] text-brand-heading hover:underline">
                {value}
              </a>
            </span>
          </li>
        ))}
      </ul>

      {room.tags?.length > 0 && <div className="-mt-1">
        <h2 className={widgetTitle}>Related Tags</h2>
        <ul className="mt-[17px] flex flex-wrap gap-2">
          {room.tags.map((t) => (
            <li
              key={t}
              className="rounded-lg border border-brand-border bg-brand-cream px-3 py-[5px] text-lg leading-[30px] text-brand-heading"
            >
              {t}
            </li>
          ))}
        </ul>
      </div>}
    </div>
  );
}
