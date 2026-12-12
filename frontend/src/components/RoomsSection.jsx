import { useState } from "react";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Keyboard } from "swiper/modules";
import { HiOutlineHeart, HiHeart } from "react-icons/hi";
import { HiOutlineUser, HiChevronRight } from "react-icons/hi2";
import { PiBed } from "react-icons/pi";
import "swiper/css";
import { rooms } from "../data/rooms";
import { liveRoomCatalogue, useRoomCatalogue } from "../lib/useRoomCatalogue";
import SectionHeading from "./SectionHeading";
import { SwapIcon } from "./ui/ButtonParts";

const order = ["dormitory-room", "suite-room", "deluxe-room"];
const previewRooms = liveRoomCatalogue ? [] : order.map((slug) => rooms.find((r) => r.slug === slug)).filter(Boolean);

export function RoomCard({ room }) {
  const [liked, setLiked] = useState(false);
  const href = `/accommodation/${room.slug}`;
  return (
    <article data-reveal className="card-hover group flex h-full flex-col rounded-3xl border border-brand-border bg-white p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-5 text-base text-brand-text">
            {room.type && <span className="flex items-center gap-2">
              <PiBed className="text-lg text-brand-heading" aria-hidden /> {room.type}
            </span>}
            {room.guests && <span className="flex items-center gap-2">
              <HiOutlineUser className="text-lg text-brand-heading" aria-hidden /> {room.guests}
            </span>}
          </div>
          <p className="mt-3 font-heading text-lg text-brand-text">
            From <span className="text-2xl text-brand-heading">{room.priceLabel ?? `₹${room.price}`}</span> / Per Night
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLiked((v) => !v)}
          aria-label={liked ? `Remove ${room.name} from wishlist` : `Add ${room.name} to wishlist`}
          aria-pressed={liked}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[10px] bg-[rgba(201,122,79,0.1)] text-[23px] text-brand-dark transition-colors hover:bg-[rgba(201,122,79,0.2)]"
        >
          {liked ? <HiHeart className="text-[#c97a4f]" /> : <HiOutlineHeart />}
        </button>
      </div>

      <Link to={href} className="mt-6 block overflow-hidden rounded-xl" tabIndex={-1} aria-hidden>
        <img
          src={room.cover}
          alt=""
          loading="lazy"
          className="h-[224px] w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </Link>

      <div className="mt-5 flex flex-1 flex-col rounded-xl bg-gradient-to-b from-brand-cream to-[#f9f4ef]/40 p-6">
        <h3 className="font-heading text-2xl leading-9 text-brand-heading">
          <Link
            to={href}
            className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 hover:bg-[length:100%_1px]"
          >
            {room.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-3 text-base leading-[26.5px] text-brand-text">
          {room.tagline} {room.desc}
        </p>
        <Link
          to={href}
          className="link-arrow mt-3 inline-flex w-fit items-center gap-1.5 text-base font-medium uppercase text-brand-heading hover:text-brand-copper-text"
        >
          Explore now <SwapIcon icon={HiChevronRight} className="text-sm" />
          <span className="sr-only">: {room.name}</span>
        </Link>
      </div>
    </article>
  );
}

export default function RoomsSection() {
  const { data, loading, failed, retry } = useRoomCatalogue();
  const homeRooms = liveRoomCatalogue ? data ?? [] : previewRooms;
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
        {homeRooms.length > 0 && <Swiper
          modules={[A11y, Keyboard]}
          loop={homeRooms.length > 1}
          speed={1000}
          spaceBetween={30}
          slidesPerView={1}
          keyboard={{ enabled: true, onlyInViewport: true }}
          breakpoints={{ 576: { slidesPerView: 2 }, 1200: { slidesPerView: 3 } }}
          className="!-mb-10 mt-11 !px-1 !pb-10 !pt-3"
        >
          {(homeRooms.length > 1 ? [...homeRooms, ...homeRooms] : homeRooms).map((room, i) => (
            <SwiperSlide key={`${room.slug}-${i}`} className="!h-auto">
              <RoomCard room={room} />
            </SwiperSlide>
          ))}
        </Swiper>}
      </div>
    </section>
  );
}
