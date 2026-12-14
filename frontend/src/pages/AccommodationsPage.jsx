import { Link } from "react-router-dom";
import RoomsPageTitle from "../components/rooms/RoomsPageTitle";
import Button from "../components/ui/Button";
import { useRoomCatalogue } from "../lib/useRoomCatalogue";
import { formatRupees, usePublicData } from "../lib/usePublicData";

const guests = (r) =>
  r.maxChildren ? `Up to ${r.maxAdults} adults · ${r.maxChildren} child` : `Up to ${r.maxAdults} ${r.maxAdults === 1 ? "guest" : "adults"}`;

const dayRange = (p) => (p.minDays === p.maxDays ? (p.minDays === 1 ? "One day" : `${p.minDays} days`) : `${p.minDays} to ${p.maxDays} days`);

/** A photo that fills its frame, with a soft shade so text on top stays readable. */
function Photo({ src, alt = "", className = "", children }) {
  return (
    <div className={`relative overflow-hidden bg-brand-dark ${className}`}>
      {src && <img src={src} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10" aria-hidden />
      <div className="relative flex h-full flex-col justify-end p-6 text-white sm:p-8">{children}</div>
    </div>
  );
}

function Status({ state, empty }) {
  if (state.loading) return <p role="status" className="text-white">Loading…</p>;
  if (state.failed) {
    return (
      <p role="alert" className="text-white">
        Unavailable right now.{" "}
        <button type="button" className="underline underline-offset-4" onClick={state.retry}>Try again</button>
      </p>
    );
  }
  return <p className="text-white/85">{empty}</p>;
}

/** Opening: three photos, one for each part of the resort, with the starting price on each. */
function Hero({ rooms, banquet, pool }) {
  const feature = rooms.data?.[0];
  const venue = banquet.data?.packages?.[0];
  const pass = (pool.data?.passes ?? []).find((p) => p.image?.url);
  const cheapest = (rooms.data ?? []).reduce((m, r) => (r.fromPrice && (m === null || r.fromPrice.amount < m.amount) ? r.fromPrice : m), null);
  return (
    <section className="bg-brand-dark px-4 pb-4 pt-4 sm:px-6 lg:px-[15px]" aria-label="Stays at The Royal Lush">
      <div className="mx-auto grid max-w-[1290px] gap-4 md:grid-cols-2 lg:h-[680px] lg:grid-cols-[1.4fr_1fr] lg:grid-rows-2">
        <Link to="/accommodations/rooms-suites" className="group md:row-span-2">
          <Photo src={feature?.cover} alt={feature ? `${feature.name} at The Royal Lush` : ""} className="h-[420px] rounded-3xl lg:h-full">
            <p className="text-sm text-white/80">Rooms and suites</p>
            <p className="mt-2 font-heading text-[40px] leading-[1.05] sm:text-[56px]">Rest in comfort</p>
            <p className="mt-3 text-lg text-white/90">{cheapest ? `From ${cheapest.formatted} per night` : "Rooms from the resort"}</p>
          </Photo>
        </Link>
        <Link to="/banquet-wedding" className="group">
          <Photo src={venue?.image?.url} alt={venue?.image?.alt || ""} className="h-[260px] rounded-3xl">
            <p className="text-sm text-white/80">Weddings and celebrations</p>
            <p className="mt-1 font-heading text-3xl">{venue ? `From ${formatRupees(venue.pricePerDay)} a day` : "Venue packages"}</p>
          </Photo>
        </Link>
        <Link to="/swimming-pool" className="group">
          <Photo src={pass?.image?.url} alt={pass?.image?.alt || ""} className="h-[260px] rounded-3xl">
            <p className="text-sm text-white/80">Swimming pool</p>
            <p className="mt-1 font-heading text-3xl">{pass ? `Day passes from ${pass.adultPrice?.formatted ?? ""}` : "Day passes"}</p>
          </Photo>
        </Link>
      </div>
    </section>
  );
}

/** Each room as a tall photo with its name and price on the picture. */
function Rooms({ rooms }) {
  return (
    <section className="px-4 py-20 sm:px-6 lg:px-[15px] lg:py-28" aria-labelledby="rooms">
      <div className="mx-auto max-w-[1290px]">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <h2 id="rooms" className="font-heading text-[40px] leading-[1.05] text-brand-heading sm:text-[56px]">Choose your room</h2>
          <p className="max-w-[380px] text-lg leading-8 text-brand-text">Tap a room to see more photos, what is included and how to book.</p>
        </div>
        <ul className="mt-12 grid gap-6 md:grid-cols-3">
          {rooms.map((r) => (
            <li key={r.slug}>
              <Link to={`/accommodation/${r.slug}`} className="group block">
                <Photo src={r.cover} alt={`${r.name} at The Royal Lush`} className="aspect-[3/4] rounded-3xl">
                  <p className="text-sm text-white/80">{r.type}</p>
                  <p className="mt-1 font-heading text-[34px] leading-tight">{r.name}</p>
                  <p className="mt-2 text-base text-white/90">{guests(r)}</p>
                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/25 pt-5">
                    <p className="font-heading text-2xl">{r.priceLabel}<span className="font-body text-sm text-white/80"> / night</span></p>
                    <span className="rounded-full bg-white px-4 py-2 text-sm font-medium text-brand-dark transition-colors group-hover:bg-brand-copper group-hover:text-white">View room</span>
                  </div>
                </Photo>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Weddings: one wide photo, with the three package options laid over it. */
function Weddings({ banquet }) {
  const packages = [...(banquet.data?.packages ?? [])].sort((a, b) => a.minDays - b.minDays);
  const photo = packages.find((p) => p.image?.url)?.image;
  return (
    <section className="px-4 pb-20 sm:px-6 lg:px-[15px] lg:pb-28" aria-labelledby="weddings">
      <div className="mx-auto max-w-[1290px]">
        {packages.length === 0 ? (
          <div className="rounded-3xl bg-brand-cream p-10"><Status state={banquet} empty="Venue packages will appear here soon." /></div>
        ) : (
          <Link to="/banquet-wedding" className="group block">
            <Photo src={photo?.url} alt={photo?.alt || "Wedding venue at The Royal Lush"} className="min-h-[560px] rounded-3xl lg:min-h-[620px]">
              <h2 id="weddings" className="max-w-[640px] font-heading text-[40px] leading-[1.05] sm:text-[60px]">Weddings and celebrations</h2>
              <ul className="mt-10 grid gap-4 md:grid-cols-3">
                {packages.map((p) => (
                  <li key={p.slug} className="rounded-2xl bg-white/15 p-5 backdrop-blur-sm">
                    <p className="text-sm text-white/85">{dayRange(p)}</p>
                    <p className="mt-2 font-heading text-3xl">{formatRupees(p.pricePerDay)}</p>
                    <p className="text-sm text-white/80">per day</p>
                  </li>
                ))}
              </ul>
              <span className="mt-8 inline-flex w-fit items-center rounded-full bg-white px-6 py-3 text-base font-medium text-brand-dark transition-colors group-hover:bg-brand-copper group-hover:text-white">See venue details</span>
            </Photo>
          </Link>
        )}
      </div>
    </section>
  );
}

/** Pool: a photo for each pass, with the price on it. */
function Pool({ pool }) {
  const passes = pool.data?.passes ?? [];
  return (
    <section className="bg-brand-cream px-4 py-20 sm:px-6 lg:px-[15px] lg:py-28" aria-labelledby="pool">
      <div className="mx-auto max-w-[1290px]">
        <h2 id="pool" className="font-heading text-[40px] leading-[1.05] text-brand-heading sm:text-[56px]">A day by the water</h2>
        {passes.length === 0 ? (
          <div className="mt-12"><Status state={pool} empty="Pool passes will appear here soon." /></div>
        ) : (
          <ul className="mt-12 grid gap-6 md:grid-cols-2">
            {passes.map((p) => (
              <li key={p.slug}>
                <Link to="/swimming-pool" className="group block">
                  <Photo src={p.image?.url} alt={p.image?.alt || p.name} className="aspect-[4/3] rounded-3xl">
                    <p className="text-sm text-white/80">{p.kind === "party" ? "Private party" : "Day pass"}</p>
                    <p className="mt-1 font-heading text-[32px] leading-tight">{p.name}</p>
                    <p className="mt-2 max-w-[420px] text-base text-white/90">{p.description}</p>
                    <p className="mt-5 font-heading text-2xl">
                      {p.kind === "party" ? formatRupees(p.flatPrice) : formatRupees(p.adultPrice)}
                      <span className="font-body text-sm text-white/80"> {p.kind === "party" ? "per party" : "per adult, per day"}</span>
                    </p>
                  </Photo>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section className="px-4 py-20 text-center sm:px-6 lg:px-[15px]">
      <h2 className="mx-auto max-w-[720px] font-heading text-[36px] leading-tight text-brand-heading sm:text-[48px]">Not sure which to choose?</h2>
      <p className="mx-auto mt-4 max-w-[520px] text-lg leading-8 text-brand-text">Send your dates and how many people are coming. We will suggest the right stay and reply by email.</p>
      <div className="mt-8 flex justify-center">
        <Button as={Link} to="/contact">Send an enquiry</Button>
      </div>
    </section>
  );
}

export default function AccommodationsPage() {
  const rooms = useRoomCatalogue();
  const banquet = usePublicData("/api/v1/banquet");
  const pool = usePublicData("/api/v1/pool");
  const roomList = rooms.data ?? [];

  return (
    <>
      <RoomsPageTitle title="Accommodations" crumbs={[{ label: "Home", to: "/" }, { label: "Accommodations" }]} />
      <Hero rooms={rooms} banquet={banquet} pool={pool} />
      {roomList.length > 0 && <Rooms rooms={roomList} />}
      <Weddings banquet={banquet} />
      <Pool pool={pool} />
      <Closing />
    </>
  );
}
