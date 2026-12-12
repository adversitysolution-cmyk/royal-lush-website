import { motion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import {
  HiOutlineUserGroup,
  HiOutlineSparkles,
  HiOutlinePuzzlePiece,
  HiOutlineSun,
  HiOutlineCake,
  HiOutlineWifi,
  HiOutlineTruck,
  HiOutlineCalendarDays,
} from "react-icons/hi2";
import "swiper/css";
import "swiper/css/pagination";

const amenities = [
  { icon: HiOutlineUserGroup, title: "Guest Services", desc: "Experience attentive hospitality and helpful assistance throughout your stay." },
  { icon: HiOutlineSparkles, title: "Laundry Service", desc: "Enjoy convenient washing, drying and ironing services during your stay." },
  { icon: HiOutlinePuzzlePiece, title: "Kids' Play Zone", desc: "Give little ones a fun place to play and enjoy joyful moments during your family getaway." },
  { icon: HiOutlineSun, title: "Swimming Pool", desc: "Refresh your mind and unwind with a relaxing swim in our inviting pool." },
  { icon: HiOutlineCake, title: "Restaurant", desc: "Enjoy delicious meals in a welcoming setting made for memorable dining experiences." },
  { icon: HiOutlineWifi, title: "Wi-Fi", desc: "Stay connected with convenient internet access throughout your visit." },
  { icon: HiOutlineTruck, title: "Parking", desc: "Enjoy convenient parking facilities for a smooth and hassle-free arrival." },
  { icon: HiOutlineCalendarDays, title: "Event Facilities", desc: "Celebrate special occasions with a welcoming venue for functions and gatherings." },
];

function AmenityCard({ a }) {
  return (
    <div className="flex h-full flex-col items-center gap-4 rounded-2xl bg-white p-6 text-center shadow-sm">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-cream text-3xl text-brand-green">
        <a.icon />
      </div>
      <h3 className="font-heading text-lg text-brand-dark">{a.title}</h3>
      <p className="text-xs text-brand-text">{a.desc}</p>
    </div>
  );
}

export default function AmenitiesGrid() {
  return (
    <section className="bg-brand-cream py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
            Our Amenities
          </p>
          <h2 className="font-heading text-4xl text-brand-dark sm:text-5xl">
            Enjoy Premium Amenities for a Comfortable Stay
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-14"
        >
          <Swiper
            modules={[Autoplay, Pagination]}
            spaceBetween={20}
            slidesPerView={1.6}
            pagination={{ clickable: true }}
            autoplay={{ delay: 3000 }}
            loop
            breakpoints={{
              640: { slidesPerView: 2.4 },
              1024: { slidesPerView: 4 },
              1280: { slidesPerView: 5 },
            }}
            className="!pb-14"
          >
            {amenities.map((a) => (
              <SwiperSlide key={a.title} className="h-auto">
                <AmenityCard a={a} />
              </SwiperSlide>
            ))}
          </Swiper>
        </motion.div>
      </div>
    </section>
  );
}
