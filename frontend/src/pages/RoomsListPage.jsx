import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import RoomsPageTitle from "../components/rooms/RoomsPageTitle";
import { useRoomCatalogue } from "../lib/useRoomCatalogue";

const btnClass =
  "btn-cta inline-flex min-h-12 items-center justify-center rounded-lg border border-[#20583f] bg-[#20583f] px-[22px] py-3 text-sm font-semibold leading-[1.4] text-white hover:border-[#362618] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#20583f]";

export default function RoomsListPage() {
  const reduceMotion = useReducedMotion();
  const { data, loading, failed, retry } = useRoomCatalogue();
  const list = data ?? [];

  return (
    <>
      <RoomsPageTitle title="Rooms & Suites" crumbs={[{ label: "Home", to: "/" }, { label: "Rooms & Suites" }]} />

      <section className="bg-white px-4 py-20 sm:px-6 lg:px-[15px] lg:pb-[190px] lg:pt-[130px]">
        <div className="mx-auto max-w-[1290px]">
          <div className="mx-auto mb-7 max-w-[780px] text-center sm:mb-[42px]">
            <h2 className="mb-4 font-heading text-[30px] leading-[1.15] text-[#20583f] sm:text-[38px] lg:text-[46px]">
              Find your perfect stay
            </h2>
            <p className="mb-3 text-base leading-[1.8] text-brand-text sm:text-lg">
              Explore the room types at The Royal Lush.
            </p>

          </div>

          {loading && <p role="status">Loading rooms…</p>}
          {failed && (
            <div>
              <p role="alert">Room listings are temporarily unavailable.</p>
              <button type="button" className={`${btnClass} mt-3`} onClick={retry}>Try again</button>
            </div>
          )}
          {!loading && !failed && list.length === 0 && <p>No rooms are currently listed.</p>}

          <ul className="grid gap-6 sm:grid-cols-2 sm:gap-7 lg:grid-cols-3">
            {list.map((room, i) => {
              const href = `/accommodation/${room.slug}`;
              const guests = room.maxChildren
                ? `Up to ${room.maxAdults} adults · ${room.maxChildren} child`
                : `Up to ${room.maxAdults} ${room.maxAdults === 1 ? "guest" : "adults"}`;
              return (
                <motion.li
                  key={room.slug}
                  initial={reduceMotion ? false : { opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ delay: i * 0.08, duration: 0.6 }}
                  className="flex h-full flex-col overflow-hidden rounded-3xl border border-[#e4e8e0] bg-white shadow-[0_8px_28px_rgba(20,60,40,0.05)]"
                >
                  <Link to={href} tabIndex={-1} aria-hidden className="relative block aspect-[4/3] overflow-hidden bg-[#f5f1ea]">
                    <img
                      src={room.cover}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={1000}
                      height={750}
                      className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                    />
                    {room.type && (
                      <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-sm font-medium text-[#20583f]">
                        {room.type}
                      </span>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col gap-3 p-6">
                    <h3 className="font-heading text-[28px] leading-10 text-[#20583f]">
                      <Link
                        to={href}
                        className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 hover:bg-[length:100%_1px]"
                      >
                        {room.name}
                      </Link>
                    </h3>
                    {room.tagline && <p className="line-clamp-2 text-base leading-7 text-brand-text">{room.tagline}</p>}
                    <ul className="flex flex-wrap gap-2">
                      <li className="rounded-full bg-[#f5f1ea] px-3 py-1 text-sm text-brand-text">{guests}</li>
                      {room.type && <li className="rounded-full bg-[#f5f1ea] px-3 py-1 text-sm text-brand-text">{room.type}</li>}
                    </ul>

                    <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-[#e4e8e0] pt-5">
                      <div>
                        <p className="text-sm uppercase tracking-[0.08em] text-brand-text">From</p>
                        <p className="font-heading text-3xl text-[#20583f]">{room.priceLabel}</p>
                        <p className="text-sm text-brand-text">per night</p>
                      </div>
                      <Link to={href} className={btnClass}>
                        View details<span className="sr-only">: {room.name}</span>
                      </Link>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
