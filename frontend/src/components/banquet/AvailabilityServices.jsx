import { useState } from "react";
import { PiCalendarStarLight, PiCaretDoubleRight, PiConfettiLight, PiBuildingsLight } from "react-icons/pi";
import { container } from "./shared";
import { RollText } from "../ui/ButtonParts";

const services = [
  {
    icon: PiConfettiLight,
    title: "Wedding Packages",
    items: ["Wedding Celebration", "Reception & Engagement Events", "Custom Event Arrangements"],
  },
  {
    icon: PiCalendarStarLight,
    title: "Event Hosting",
    items: ["Banquet Hall Enquiries", "Wedding & Reception Celebrations", "Corporate & Family Gatherings"],
  },
  {
    icon: PiBuildingsLight,
    title: "Celebration Plan",
    items: ["Discuss Your Event Date", "Check Venue Availability or Obtainability", "Enquire About Pricing and Details"],
  },
];

// Rotations for the four filigree corners of the green panel (TL, TR, BR, BL).
const corners = [
  "left-2.5 top-2.5",
  "right-2.5 top-2.5 rotate-90",
  "right-2.5 bottom-2.5 rotate-180",
  "left-2.5 bottom-2.5 -rotate-90",
];

const fieldClass =
  "h-14 w-full border border-black/10 bg-[#f2edd8] px-5 text-base text-brand-text outline-none transition-colors focus-visible:border-[#314a35] focus-visible:ring-2 focus-visible:ring-[#314a35]/25 [color-scheme:light]";
const labelClass = "mb-[10px] block text-base font-medium uppercase leading-[26.56px] tracking-[0.96px] text-[#314a35]";

function AvailabilityForm() {
  const [range, setRange] = useState({ start: "", end: "" });
  const update = (key) => (e) => setRange((r) => ({ ...r, [key]: e.target.value }));
  const handleSubmit = (e) => {
    e.preventDefault();
    alert(`Checking banquet availability:\nEvent start: ${range.start || "—"}\nEnd (exclusive): ${range.end || "—"}`);
  };

  return (
    <form onSubmit={handleSubmit} className="mt-10 lg:mt-[60px]">
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-[1fr_1fr_217px] lg:items-end lg:gap-x-[21px]">
        <label className="block">
          <span className={labelClass}>Event start date *</span>
          <input type="date" required value={range.start} onChange={update("start")} className={fieldClass} />
        </label>
        <label className="block">
          <span className={labelClass}>End date (exclusive) *</span>
          <input
            type="date"
            required
            min={range.start || undefined}
            value={range.end}
            onChange={update("end")}
            className={fieldClass}
          />
        </label>
        <button
          type="submit"
          className="btn-cta h-14 whitespace-nowrap bg-[#5eb253] px-3 text-[15px] font-medium uppercase tracking-[0.6px] text-brand-dark hover:text-white md:col-span-2 lg:col-span-1"
        >
          <RollText>Check availability</RollText>
        </button>
      </div>
      <p className="mt-[22px] text-sm leading-[22.4px] text-[#374d3e]">
        Select your event date range, then check venue availability. For a one-day event, choose the following date
        as the exclusive end date. Venue packages are booked as a group.
      </p>
    </form>
  );
}

export default function AvailabilityServices() {
  return (
    <section id="banquet-availability" className="scroll-mt-24 bg-[#fcf7e1] pb-20 pt-[60px] lg:pb-[121px]">
      <div className={container}>
        <div aria-hidden className="mx-auto h-20 w-0.5 bg-gradient-to-b from-[#314a35]/30 to-transparent" />
        <img
          src="/images/boutique-search-section-icon.svg"
          alt=""
          aria-hidden
          className="mx-auto mt-[25px] h-6 w-[180px]"
        />
        <h2 className="mt-[11px] text-center font-heading text-[32px] leading-[1.2] text-[#314a35] lg:text-[40px]">
          Check Banquet Availability
        </h2>
        <AvailabilityForm />

        <div
          aria-hidden
          className="mt-16 h-px bg-[linear-gradient(90deg,rgba(255,255,255,0)_0%,rgba(0,0,0,0.1)_24.51%,rgba(0,0,0,0.15)_50%,rgba(0,0,0,0.1)_75.49%,rgba(255,255,255,0)_100%)] lg:mt-[120px]"
        />

        <div className="mt-16 grid gap-[15px] sm:grid-cols-2 lg:mt-[120px] lg:grid-cols-[310fr_305fr_315fr_315fr]">
          <div className="relative flex min-h-[340px] flex-col items-center justify-center bg-[#5eb253] px-10 py-14 text-center text-brand-dark lg:min-h-[424px]">
            {corners.map((pos) => (
              <img
                key={pos}
                src="/images/service-shape-1.svg"
                alt=""
                aria-hidden
                className={`absolute h-[54px] w-[54px] ${pos}`}
              />
            ))}
            <h2 className="font-heading text-[34px] leading-[1.3] lg:text-[40px]">Our Services &amp; Facilities</h2>
            <p className="mt-5 text-lg leading-[27px]">
              Discover elegant venues and arrangements for weddings, receptions, family gatherings and special
              celebrations at The Royal Lush.
            </p>
          </div>

          {services.map((s) => (
            <article key={s.title} data-reveal className="card-hover relative bg-white p-10 lg:min-h-[424px]">
              <img
                src="/images/banquet-service-corner.svg"
                alt=""
                aria-hidden
                loading="lazy"
                className="pointer-events-none absolute right-5 top-5 h-[120px] w-[120px]"
              />
              <div className="relative flex h-[72px] w-[72px] items-center justify-center border border-[#c29a5c]/20 bg-[#c29a5c]/20">
                <s.icon aria-hidden className="text-[40px] text-[#8a6a33]" />
              </div>
              <h3 className="mt-[30px] font-heading text-2xl leading-[28.8px] text-brand-heading">{s.title}</h3>
              <ul className="mt-5 flex flex-col gap-4">
                {s.items.map((it) => (
                  <li key={it} className="flex gap-2.5 text-lg leading-[29.88px] text-brand-text">
                    <PiCaretDoubleRight aria-hidden className="mt-[9px] shrink-0 text-sm" />
                    {it}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
