import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Keyboard } from "swiper/modules";
import { HiOutlineUser } from "react-icons/hi2";
import { PiBed } from "react-icons/pi";
import "swiper/css";
import { useRoomCatalogue } from "../lib/useRoomCatalogue";
import SectionHeading from "./SectionHeading";
import Button from "./ui/Button";

const guestsLabel = (room) =>
  room.maxChildren ? `Up to ${room.maxAdults} adults · ${room.maxChildren} child` : `Up to ${room.maxAdults} ${room.maxAdults === 1 ? "guest" : "adults"}`;

/** Room card: photo first with the price on it, then the room facts, then one clear action. */
export function RoomCard({ room }) {
  const href = `/accommodation/${room.slug}`;
  return (
    <article
      data-reveal
      className="card-hover group flex h-full flex-col overflow-hidden rounded-3xl border border-brand-border bg-white shadow-[0_10px_30px_rgba(4,28,0,0.06)]"
    >
      <Link to={href} tabIndex={-1} aria-hidden className="relative block aspect-[4/3] overflow-hidden bg-brand-cream">
        <img
          src={room.cover}
          alt=""
          loading="lazy"
          decoding="async"
          width={1000}
          height={750}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" aria-hidden />
        {room.type && (
          <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-sm font-medium text-brand-heading">
            {room.type}
          </span>
        )}
        <p className="absolute bottom-4 left-4 rounded-xl bg-white px-3.5 py-2 text-brand-dark shadow-sm">
          <span className="block text-xs uppercase tracking-[0.08em] text-brand-text">From</span>
          <span className="font-heading text-2xl leading-none">{room.priceLabel}</span>
          <span className="ml-1 text-sm text-brand-text">/ night</span>
        </p>
      </Link>

      <div className="flex flex-1 flex-col gap-4 p-6">
        <h3 className="font-heading text-[28px] leading-tight text-brand-heading">
          <Link
            to={href}
            className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 hover:bg-[length:100%_1px]"
          >
            {room.name}
          </Link>
        </h3>
        {room.tagline && <p className="line-clamp-2 text-base leading-7 text-brand-text">{room.tagline}</p>}

        <ul className="grid grid-cols-2 gap-3 border-y border-brand-border py-4 text-sm text-brand-text">
          <li className="flex items-center gap-2">
            <HiOutlineUser aria-hidden className="shrink-0 text-lg text-brand-heading" />
            <span>{guestsLabel(room)}</span>
          </li>
          {room.type && (
            <li className="flex items-center gap-2">
              <PiBed aria-hidden className="shrink-0 text-lg text-brand-heading" />
              <span>{room.type}</span>
            </li>
          )}
        </ul>

        <Button as={Link} to={href} block className="mt-auto">View details</Button>
      </div>
    </article>
  );
}

export default function RoomsSection() {
  const { data, loading, failed, retry } = useRoomCatalogue();
  const homeRooms = data ?? [];
  return (
    <section id="rooms" className="relative overflow-hidden bg-white pb-24 pt-20 lg:pb-[140px] lg:pt-[82px]">
      <img
        src="/images/leaf-shape-1.svg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute -right-3 top-[149px] hidden h-[531px] w-[265px] xl:block"
      />
      <div className="relative mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-[15px]">
        <SectionHeading eyebrow="Explore Our Rooms" lines={["Comfortable Stays for Every Guest"]} shape={false} />

        {loading && <p role="status" className="mt-8">Loading rooms…</p>}
        {failed && (
          <div className="mt-8">
            <p role="alert">Room listings are temporarily unavailable.</p>
            <button type="button" className="mt-2 underline" onClick={retry}>Try again</button>
          </div>
        )}
        {!loading && !failed && homeRooms.length === 0 && <p className="mt-8">No rooms are currently listed.</p>}

        {homeRooms.length > 0 && (
          <Swiper
            modules={[A11y, Keyboard]}
            loop={homeRooms.length > 3}
            speed={700}
            spaceBetween={24}
            slidesPerView={1.15}
            grabCursor
            keyboard={{ enabled: true, onlyInViewport: true }}
            breakpoints={{ 640: { slidesPerView: 2.1 }, 1100: { slidesPerView: 3 } }}
            a11y={{ slideLabelMessage: "{{index}} / {{slidesLength}}" }}
            className="mt-10 !overflow-visible !pb-4"
          >
            {homeRooms.map((room) => (
              <SwiperSlide key={room.slug} className="!h-auto">
                <RoomCard room={room} />
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </div>
    </section>
  );
}
