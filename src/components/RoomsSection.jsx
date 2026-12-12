import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import { HiOutlineHeart } from "react-icons/hi";
import { HiOutlineUserGroup } from "react-icons/hi2";
import { PiBedBold } from "react-icons/pi";
import "swiper/css";
import "swiper/css/pagination";
import { rooms } from "../data/rooms";

function RoomCard({ room }) {
  const [liked, setLiked] = useState(false);
  return (
    <div className="group overflow-hidden rounded-3xl bg-white p-5 shadow-lg transition-shadow hover:shadow-2xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-xs text-brand-text">
          <span className="flex items-center gap-1.5">
            <PiBedBold className="text-brand-green" /> {room.type}
          </span>
          <span className="flex items-center gap-1.5">
            <HiOutlineUserGroup className="text-brand-green" /> {room.guests}
          </span>
        </div>
        <button
          onClick={() => setLiked((v) => !v)}
          aria-label="Add to wishlist"
          className={`flex h-9 w-9 items-center justify-center rounded-full bg-brand-cream transition-colors ${liked ? "text-red-500" : "text-brand-dark"}`}
        >
          <HiOutlineHeart className={liked ? "fill-current" : ""} />
        </button>
      </div>

      <p className="mt-3 text-sm text-brand-dark">
        From <span className="font-heading text-lg text-brand-green">₹{room.price}</span>{" "}
        <span className="text-xs text-brand-text">/ Per Night</span>
      </p>

      <div className="mt-4 h-56 overflow-hidden rounded-2xl">
        <img
          src={room.cover}
          alt={room.name}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
      </div>

      <div className="pt-5">
        <h3 className="font-heading text-2xl text-brand-dark">{room.name}</h3>
        <p className="mt-2 text-sm text-brand-text">{room.desc}</p>
        <Link
          to={`/accommodation/${room.slug}`}
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-green transition-colors hover:text-brand-dark"
        >
          EXPLORE NOW <span aria-hidden>→</span>
        </Link>
      </div>
    </div>
  );
}

export default function RoomsSection() {
  return (
    <section id="rooms" className="bg-brand-cream py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
            Explore Our Rooms
          </p>
          <h2 className="font-heading text-4xl text-brand-dark sm:text-5xl">
            Comfortable Stays for Every Guest
          </h2>
        </motion.div>

        <div className="mt-14 hidden gap-8 lg:grid lg:grid-cols-3">
          {rooms.map((room) => (
            <motion.div
              key={room.slug}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <RoomCard room={room} />
            </motion.div>
          ))}
        </div>

        <div className="mt-14 lg:hidden">
          <Swiper
            modules={[Autoplay, Pagination]}
            spaceBetween={24}
            slidesPerView={1.1}
            pagination={{ clickable: true }}
            autoplay={{ delay: 3500 }}
            className="!pb-12"
          >
            {rooms.map((room) => (
              <SwiperSlide key={room.slug}>
                <RoomCard room={room} />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        <div className="mt-12 text-center">
          <Link
            to="/accommodations/rooms-suites"
            className="inline-block rounded-full border-2 border-brand-dark px-8 py-3.5 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-dark hover:text-white"
          >
            EXPLORE OUR ROOMS
          </Link>
        </div>
      </div>
    </section>
  );
}
