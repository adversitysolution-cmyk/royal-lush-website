import { useReducedMotion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Autoplay, Pagination } from "swiper/modules";
import { FaParking, FaSwimmingPool, FaHotel } from "react-icons/fa";
import { MdOutlineEventAvailable, MdRoomService, MdWifi } from "react-icons/md";
import { PiTowelFill } from "react-icons/pi";
import { RiEmotionHappyFill } from "react-icons/ri";
import "swiper/css";
import "swiper/css/pagination";
import SectionHeading from "./SectionHeading";

const amenities = [
  { icon: FaParking, title: "Parking", desc: "Enjoy convenient parking facilities for a smooth and hassle-free arrival." },
  { icon: MdOutlineEventAvailable, title: "Event Facilities", desc: "Celebrate special occasions with a welcoming venue for functions and gatherings." },
  { icon: MdRoomService, title: "Guest Services", desc: "Experience attentive hospitality and helpful assistance throughout your stay." },
  { icon: PiTowelFill, title: "Laundry Service", desc: "Enjoy convenient washing, drying and ironing services during your stay." },
  { icon: RiEmotionHappyFill, title: "Kids' Play Zone", desc: "Give little ones a fun place to play and enjoy joyful moments during your family getaway." },
  { icon: FaSwimmingPool, title: "Swimming Pool", desc: "Refresh your mind and unwind with a relaxing swim in our inviting pool." },
  { icon: FaHotel, title: "Restaurant", desc: "Enjoy delicious meals in a welcoming setting made for memorable dining experiences." },
  { icon: MdWifi, title: "Wi-Fi", desc: "Stay connected with convenient internet access throughout your visit." },
];

function AmenityCard({ a }) {
  return (
    <div className="group flex h-full flex-col items-center rounded-2xl border border-[rgba(54,38,24,0.07)] bg-brand-cream p-8 text-center transition-colors duration-300 hover:border-white hover:bg-white in-[.swiper-slide-active]:border-white in-[.swiper-slide-active]:bg-white">
      <div className="relative flex h-[140px] w-[140px] shrink-0 items-center justify-center rounded-full bg-white">
        <svg
          viewBox="0 0 117 117"
          aria-hidden
          className="absolute inset-0 h-full w-full transition-transform duration-[1200ms] ease-out group-hover:rotate-180 motion-reduce:transition-none"
        >
          <circle cx="58.5" cy="58.5" r="55" fill="none" stroke="#c97a4f" strokeWidth="1" strokeDasharray="86 346" />
          <circle
            cx="58.5"
            cy="58.5"
            r="55"
            fill="none"
            stroke="#c97a4f"
            strokeWidth="1"
            strokeDasharray="86 346"
            strokeDashoffset="-173"
          />
        </svg>
        <a.icon className="text-[46px] text-brand-heading" aria-hidden />
      </div>
      <h3 className="mt-[34px] font-heading text-2xl leading-[29px] text-brand-heading">{a.title}</h3>
      <p className="mt-2 text-base leading-[26px] text-brand-text">{a.desc}</p>
    </div>
  );
}

export default function AmenitiesGrid() {
  const reduceMotion = useReducedMotion();
  return (
    <section
      id="amenities"
      className="bg-gradient-to-b from-brand-cream to-[#f9f4ef] px-4 pb-24 pt-20 sm:px-[15px] lg:pb-[140px] lg:pt-[116px]"
    >
      <div className="mx-auto max-w-[1290px]">
        <div className="flex items-center justify-between gap-8">
          <SectionHeading
            align="left"
            shape={false}
            eyebrow="Our Amenities"
            lines={["Enjoy Premium Amenities for a", "Comfortable Stay."]}
            className="max-w-[1022px]"
          />
          <img
            src="/images/dumbbell.png"
            alt=""
            aria-hidden
            loading="lazy"
            className="hidden h-[211px] w-[211px] shrink-0 object-contain md:block"
          />
        </div>

        <Swiper
          data-reveal
          onFocus={(e) => e.currentTarget.swiper?.autoplay?.stop()}
          onBlur={(e) => !reduceMotion && !e.currentTarget.contains(e.relatedTarget) && e.currentTarget.swiper?.autoplay?.start()}
          modules={[A11y, Autoplay, Pagination]}
          loop
          speed={800}
          spaceBetween={18}
          slidesPerView={1}
          autoplay={reduceMotion ? false : { delay: 3000, disableOnInteraction: false, pauseOnMouseEnter: true }}
          pagination={{ clickable: true }}
          breakpoints={{ 768: { slidesPerView: 3 }, 1200: { slidesPerView: 5 } }}
          className="amenities-swiper mt-14 !pb-16 lg:mt-[60px]"
        >
          {amenities.map((a) => (
            <SwiperSlide key={a.title} className="!h-auto">
              <AmenityCard a={a} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}
