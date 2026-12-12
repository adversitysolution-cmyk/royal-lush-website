import { useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Autoplay } from "swiper/modules";
import { HiStar, HiArrowLongLeft, HiArrowLongRight } from "react-icons/hi2";
import "swiper/css";

const reviews = [
  {
    name: "Imran Shah",
    role: "Vacation Planner",
    img: "/images/imran.png",
    rating: 5,
    text: "Beautiful, quiet place with a great view. Safe, easy to walk around, and perfect for a romantic stroll or photoshoot. Food is a bit pricey for the taste, but great value overall.",
  },
  {
    name: "Sujit Rav",
    role: "Corporate Guest",
    img: "/images/fbedjn.png",
    rating: 5,
    text: "Excellent service from check in to checkout. The staff was attentive, the rooms were spotless and the overall atmosphere was relaxing. Looking forward to visiting again soon.",
  },
  {
    name: "Rohit Thakur",
    role: "Travel Photographer",
    img: "/images/rohit.png",
    rating: 4,
    text: "One of the best resorts I’ve visited. Excellent hospitality, quick service, peaceful atmosphere, and outstanding food. Luxurious, child-friendly, and great value. Will definitely visit again!",
  },
  {
    name: "Nitesh Prash",
    role: "Lifestyle Influencer",
    img: "/images/nitish.png",
    rating: 5,
    text: "Nice place everything is good. Views, swimming pool, rooms and food. Service can be improved.",
  },
  {
    name: "Arobindu Sarkar",
    role: "Heritage Hunter",
    img: "/images/arobindu-sarkar.png",
    rating: 5,
    text: "Excellent quality and great service. The staff were friendly and helpful, and everything met my expectations. Highly recommended!",
  },
];

function Card({ r }) {
  return (
    <figure className="group/card relative rounded-3xl bg-[#f3f1ef] p-8 transition-colors duration-500 in-[.swiper-slide-active]:bg-brand-dark">
      <img
        src="/images/shape15.svg"
        alt=""
        aria-hidden
        className="absolute right-8 top-[34px] h-11 w-[74px] opacity-60 transition-[filter] duration-500 in-[.swiper-slide-active]:invert"
      />
      <figcaption className="flex items-center gap-4">
        <img src={r.img} alt="" loading="lazy" className="h-[60px] w-[60px] shrink-0 rounded-full object-cover" />
        <div>
          <p className="font-heading text-2xl leading-[29px] text-brand-heading transition-colors duration-500 in-[.swiper-slide-active]:text-white">{r.name}</p>
          <p className="text-base text-brand-text transition-colors duration-500 in-[.swiper-slide-active]:text-white/80">{r.role}</p>
        </div>
      </figcaption>
      <blockquote className="mt-6 pl-0 text-xl leading-[33px] text-brand-text transition-colors duration-500 in-[.swiper-slide-active]:text-white sm:pl-[76px]">
        {r.text}
      </blockquote>
      <div className="mt-5 flex gap-1 sm:pl-[76px]" aria-label={`Rated ${r.rating} out of 5`} role="img">
        {Array.from({ length: 5 }).map((_, i) => (
          <HiStar
            key={i}
            aria-hidden
            className={`text-lg transition-colors duration-500 ${
              i < r.rating ? "text-brand-dark in-[.swiper-slide-active]:text-white" : "text-black/25 in-[.swiper-slide-active]:text-white/30"
            }`}
          />
        ))}
      </div>
    </figure>
  );
}

export default function Testimonials() {
  const reduceMotion = useReducedMotion();
  const [swiper, setSwiper] = useState(null);
  const arrowClass =
    "flex h-14 w-14 items-center justify-center rounded-full border border-white/40 text-2xl text-white transition-colors hover:bg-white hover:text-brand-dark";
  return (
    <section
      id="testimonials"
      className="relative overflow-hidden bg-brand-dark bg-cover bg-center pb-40 pt-24 lg:pb-[200px] lg:pt-[125px]"
      style={{ backgroundImage: "url('/images/hotel-reservations-testimonial-bg.webp')" }}
    >
      <div className="absolute inset-0 bg-black/20" aria-hidden />
      <div className="relative mx-auto max-w-[1290px] px-4 sm:px-6 lg:px-[10px]">
        <p className="text-base font-medium uppercase leading-4 tracking-[0.96px] text-white">Client&apos;s Feedback</p>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <h2 className="font-heading text-[36px] leading-[1.2] text-white sm:text-5xl lg:text-[60px] lg:leading-[78px]">
            What Our Customers Says
          </h2>
          <div className="flex gap-3">
            <button type="button" onClick={() => swiper?.slidePrev()} className={arrowClass} aria-label="Previous review">
              <HiArrowLongLeft aria-hidden />
            </button>
            <button type="button" onClick={() => swiper?.slideNext()} className={arrowClass} aria-label="Next review">
              <HiArrowLongRight aria-hidden />
            </button>
          </div>
        </div>
      </div>

      <div
        className="relative mt-11"
        onFocus={() => swiper?.autoplay?.stop()}
        onBlur={(e) => !reduceMotion && !e.currentTarget.contains(e.relatedTarget) && swiper?.autoplay?.start()}
      >
        <Swiper
          modules={[A11y, Autoplay]}
          loop
          centeredSlides
          speed={800}
          spaceBetween={30}
          slidesPerView={1.15}
          onSwiper={setSwiper}
          autoplay={reduceMotion ? false : { delay: 3000, disableOnInteraction: false, pauseOnMouseEnter: true }}
          breakpoints={{ 768: { slidesPerView: 2 }, 1200: { slidesPerView: 3.6 } }}
          className="!items-start"
        >
          {[...reviews, ...reviews].map((r, i) => (
            <SwiperSlide key={`${r.name}-${i}`} className="!h-auto">
              <Card r={r} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      <img
        src="/images/section-line-shape.webp"
        alt=""
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-0 h-[53px] w-full object-cover"
      />
    </section>
  );
}
