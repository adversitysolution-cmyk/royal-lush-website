import { PiClock, PiCheckCircle, PiUsers, PiTag, PiSwimmingPool, PiShieldCheck, PiBaby } from "react-icons/pi";
import RoomsPageTitle from "../components/rooms/RoomsPageTitle";
import { OfferRow } from "../components/ui/OfferCard";
import Button from "../components/ui/Button";
import PoolEnquiry from "../components/pool/PoolEnquiry";
import { formatRupees, usePublicData } from "../lib/usePublicData";

/** 24-hour "09:00" → "9:00 AM". */
function clock(t) {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

function Passes({ passes }) {
  return (
    <ul className="grid gap-16 lg:gap-20">
      {passes.map((pass, i) => {
        const isParty = pass.kind === "party";
        return (
          <li key={pass.slug}>
            <OfferRow
              reverse={i % 2 === 1}
              to="#pool-enquiry"
              image={pass.image}
              label={isParty ? "Private party" : "Day pass"}
              title={pass.name}
              description={pass.description}
              facts={
                isParty
                  ? [
                      { icon: PiUsers, label: "Group size", value: "Up to 50 guests" },
                      { icon: PiClock, label: "Booking", value: "Whole pool slot" },
                    ]
                  : [
                      { icon: PiTag, label: "Adults", value: formatRupees(pass.adultPrice) + " per day" },
                      { icon: PiBaby, label: "Children", value: `${formatRupees(pass.childPrice)} per day, up to ${pass.childMaxAge ?? 10} years` },
                    ]
              }
              highlights={pass.highlights ?? []}
              price={formatRupees(isParty ? pass.flatPrice : pass.adultPrice)}
              unit={isParty ? "per party" : "per adult, per day"}
              cta="Enquire now"
            />
          </li>
        );
      })}
    </ul>
  );
}

/** Visit times: one row of equal cards, in order through the day. */
function Times({ slots }) {
  return (
    <ul className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {slots.map((s) => (
        <li key={s.slug} className="flex flex-col gap-4 rounded-3xl border border-brand-border bg-white p-7 shadow-[0_10px_30px_rgba(4,28,0,0.06)]">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-cream text-xl text-brand-heading">
            <PiClock aria-hidden />
          </span>
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-brand-copper-text">{s.label}</p>
          <p className="mt-auto font-heading text-[28px] leading-tight text-brand-heading">
            {clock(s.startsAt)} – {clock(s.endsAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}

const RULES = [
  { icon: PiBaby, title: "Supervision", text: "Children must be supervised by a responsible adult at all times, especially in the water and play areas." },
  { icon: PiShieldCheck, title: "Safety", text: "Please follow the posted safety instructions and opening hours." },
  { icon: PiSwimmingPool, title: "Closures", text: "Access may be restricted for maintenance, weather or safety. We will tell you as early as we can." },
  { icon: PiCheckCircle, title: "Swimwear", text: "Swimming costumes are included in the day pass charges." },
];

export default function PoolPage() {
  const { data, loading, failed, retry } = usePublicData("/api/v1/pool");
  const passes = data?.passes ?? [];
  const slots = data?.slots ?? [];

  return (
    <>
      <RoomsPageTitle
        title="Swimming Pool"
        crumbs={[{ label: "Home", to: "/" }, { label: "Swimming Pool" }]}
        bg="/images/classic-rectangle-pools1-1.jpg"
      />

      <section className="px-4 pt-16 sm:px-6 lg:px-[15px] lg:pt-24" aria-labelledby="pool-intro">
        <div className="mx-auto grid max-w-[1290px] items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-heading">Day passes and pool parties</p>
            <h2 id="pool-intro" className="mt-3 font-heading text-[34px] leading-[1.15] text-brand-heading sm:text-[46px]">
              Spend the day by the water
            </h2>
            <p className="mt-5 max-w-[520px] text-lg leading-8 text-brand-text">
              Day passes for families and friends, and private pool parties for groups. Choose your pass, pick a visit time and send us an enquiry.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button as="a" href="#pool-passes">View passes</Button>
              <Button as="a" href="#pool-enquiry" variant="secondary" arrow={false}>Send an enquiry</Button>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {(() => {
              const adult = passes.find((p) => p.kind === "day_pass");
              const party = passes.find((p) => p.kind === "party");
              const tiles = [
                { label: "Adult day pass", value: adult ? formatRupees(adult.adultPrice) : "—", note: "per adult, per day" },
                { label: "Child day pass", value: adult ? formatRupees(adult.childPrice) : "—", note: `up to ${adult?.childMaxAge ?? 10} years, per day` },
                { label: "Pool party", value: party ? formatRupees(party.flatPrice) : "—", note: "per party, up to 50 guests" },
              ];
              return tiles.map((t, i) => (
                <div key={t.label} className={`rounded-3xl p-7 ${i === 0 ? "bg-brand-dark text-white" : "border border-brand-border bg-white text-brand-heading"}`}>
                  <dt className={`text-sm font-semibold uppercase tracking-[0.08em] ${i === 0 ? "text-white/70" : "text-brand-copper-text"}`}>{t.label}</dt>
                  <dd className="mt-3 font-heading text-[40px] leading-none">{t.value}</dd>
                  <dd className={`mt-2 text-sm ${i === 0 ? "text-white/75" : "text-brand-text"}`}>{t.note}</dd>
                </div>
              ));
            })()}
          </dl>
        </div>
      </section>

      <section id="pool-passes" className="scroll-mt-32 px-4 py-16 sm:px-6 lg:px-[15px] lg:py-24" aria-labelledby="pool-passes-title">
        <div className="mx-auto max-w-[1290px]">
          <h2 id="pool-passes-title" className="font-heading text-[32px] leading-tight text-brand-heading sm:text-[40px]">Passes and pool parties</h2>
          {loading && <p role="status" className="mt-8">Loading pool passes…</p>}
          {failed && (
            <div className="mt-8">
              <p role="alert">Pool passes are temporarily unavailable.</p>
              <button type="button" className="mt-2 underline" onClick={retry}>Try again</button>
            </div>
          )}
          {!loading && !failed && passes.length === 0 && <p className="mt-8">Pool passes will appear here soon.</p>}
          {passes.length > 0 && <div className="mt-12"><Passes passes={passes} /></div>}
        </div>
      </section>

      {slots.length > 0 && (
        <section className="bg-brand-cream px-4 py-16 sm:px-6 lg:px-[15px] lg:py-24" aria-labelledby="pool-times">
          <div className="mx-auto max-w-[1290px]">
            <h2 id="pool-times" className="font-heading text-[32px] leading-tight text-brand-heading sm:text-[40px]">Visit times</h2>
            <p className="mt-3 max-w-[640px] text-lg leading-8 text-brand-text">Pick the time that suits your group. Pool parties need to be booked in advance so we can prepare the whole slot.</p>
            <Times slots={slots} />
          </div>
        </section>
      )}

      <section className="bg-brand-dark px-4 py-16 text-white sm:px-6 lg:px-[15px] lg:py-24" aria-labelledby="pool-rules">
        <div className="mx-auto max-w-[1290px]">
          <div className="max-w-[640px]">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-white/70">Before you visit</p>
            <h2 id="pool-rules" className="mt-3 font-heading text-[32px] leading-tight sm:text-[40px]">Good to know</h2>
            <p className="mt-3 text-lg leading-8 text-white/80">A few simple rules keep the pool safe and pleasant for everyone.</p>
          </div>
          <ul className="mt-12 grid gap-10 border-t border-white/15 pt-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
            {RULES.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className={`flex flex-col gap-4 lg:px-8 ${i > 0 ? "lg:border-l lg:border-white/15" : "lg:pl-0"}`}>
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-2xl">
                  <Icon aria-hidden />
                </span>
                <h3 className="font-heading text-2xl">{title}</h3>
                <p className="text-base leading-7 text-white/80">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <PoolEnquiry />
    </>
  );
}
