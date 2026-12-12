import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import RoomsPageTitle from "../components/rooms/RoomsPageTitle";
import { getRoomBySlug, listOrder } from "../data/rooms";

const btnClass =
  "btn-cta inline-flex min-h-12 items-center justify-center rounded-lg border border-[#20583f] bg-[#20583f] px-[22px] py-3 text-sm font-semibold leading-[1.4] text-white hover:border-[#362618] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#20583f]";

const useLiveCatalogue = import.meta.env.VITE_LIVE_ROOM_LIST === "true";
const previewRooms = useLiveCatalogue
  ? []
  : listOrder.map(getRoomBySlug).filter(Boolean).map((room) => ({ ...room, priceLabel: `₹${room.price}` }));

export default function RoomsListPage() {
  const reduceMotion = useReducedMotion();
  const [catalogue, setCatalogue] = useState({ list: previewRooms, loading: useLiveCatalogue, failed: false });
  const [requestId, setRequestId] = useState(0);
  const { list, loading, failed } = catalogue;

  useEffect(() => {
    if (!useLiveCatalogue) return;
    const controller = new AbortController();

    async function loadRooms() {
      try {
        const response = await fetch("/api/v1/rooms", {
          credentials: "omit",
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Catalogue request failed");

        const result = await response.json();
        const list = result.data.map((room) => ({
          slug: room.slug,
          name: room.name,
          cover: room.coverImage.url,
          priceLabel: room.fromPrice.formatted,
        }));
        if (!controller.signal.aborted) setCatalogue({ list, loading: false, failed: false });
      } catch {
        if (!controller.signal.aborted) setCatalogue({ list: [], loading: false, failed: true });
      }
    }

    void loadRooms();
    return () => controller.abort();
  }, [requestId]);

  function retryCatalogue() {
    setCatalogue({ list: [], loading: true, failed: false });
    setRequestId((current) => current + 1);
  }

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
              Choose from our Deluxe Rooms, spacious Suites, or shared Dormitory beds at The Royal Lush. Explore each
              option and check availability for your dates.
            </p>
            <p className="text-sm leading-[1.7] text-[#5c665f] sm:text-[15px]">
              Dormitory stays are booked per bed. Different guests may share the same dormitory.
            </p>
          </div>

          {loading && <p role="status">Loading rooms…</p>}
          {failed && (
            <div>
              <p role="alert">Room listings are temporarily unavailable.</p>
              <button type="button" className={`${btnClass} mt-3`} onClick={retryCatalogue}>Try again</button>
            </div>
          )}
          {!loading && !failed && list.length === 0 && <p>No rooms are currently listed.</p>}

          <ul className="grid gap-6 sm:grid-cols-2 sm:gap-7 lg:grid-cols-3">
            {list.map((room, i) => {
              const href = `/accommodation/${room.slug}`;
              return (
                <motion.li
                  key={room.slug}
                  initial={reduceMotion ? false : { opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ delay: i * 0.08, duration: 0.6 }}
                  className="flex flex-col overflow-hidden rounded-[18px] border border-[#e4e8e0] bg-white shadow-[0_8px_28px_rgba(20,60,40,0.05)]"
                >
                  <Link to={href} tabIndex={-1} aria-hidden className="block overflow-hidden">
                    <img
                      src={room.cover}
                      alt=""
                      width={1000}
                      height={640}
                      className="block h-[220px] w-full object-cover transition-transform duration-700 hover:scale-105 sm:h-[230px]"
                    />
                  </Link>
                  <div className="flex flex-1 flex-wrap content-start items-center gap-3.5 p-[25px]">
                    <h3 className="w-full font-heading text-[28px] leading-10 text-[#20583f] sm:text-[32px]">
                      <Link
                        to={href}
                        className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 hover:bg-[length:100%_1px]"
                      >
                        {room.name}
                      </Link>
                    </h3>
                    <p className="mb-2 w-full text-[19px] leading-[22.8px] text-brand-text">
                      <span className="sr-only">Prices start at: </span>
                      <span className="font-heading text-2xl text-brand-dark">{room.priceLabel}</span>{" "}
                      <span>/Per Night</span>
                    </p>
                    <Link to={href} className={btnClass}>
                      View Details<span className="sr-only">: {room.name}</span>
                    </Link>
                    <Link to={`${href}#booking-form`} className={btnClass}>
                      Book<span className="sr-only"> {room.name}</span>
                    </Link>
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
