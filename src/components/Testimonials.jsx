import { motion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import { HiStar } from "react-icons/hi2";
import "swiper/css";
import "swiper/css/pagination";

const reviews = [
  {
    name: "Rohit Thakur",
    role: "Travel Photographer",
    img: "/images/rohit.png",
    text: "One of the best resorts I've visited. Excellent hospitality, quick service, peaceful atmosphere, and outstanding food. Luxurious, child-friendly, and great value.",
  },
  {
    name: "Nitesh Prash",
    role: "Lifestyle Influencer",
    img: "/images/nitish.png",
    text: "Nice place, everything is good — views, swimming pool, rooms and food. Service can be improved.",
  },
  {
    name: "arobindu sark",
    role: "Heritage Hunter",
    img: "/images/arobindu-sarkar.png",
    text: "Excellent quality and great service. The staff were friendly and helpful, and everything met my expectations. Highly recommended!",
  },
  {
    name: "Imran Shah",
    role: "Vacation Planner",
    img: "/images/imran.png",
    text: "Beautiful, quiet place with a great view. Safe, easy to walk around, and perfect for a romantic stroll or photoshoot.",
  },
  {
    name: "Sujit Rav",
    role: "Corporate Guest",
    img: "/images/fbedjn.png",
    text: "Excellent service from check-in to checkout — the staff was attentive, the rooms were spotless, and the atmosphere was relaxing.",
  },
];

function Card({ r }) {
  return (
    <div className="flex h-full flex-col rounded-3xl bg-white p-8 shadow-lg">
      <div className="flex gap-1 text-brand-gold">
        {Array.from({ length: 5 }).map((_, i) => (
          <HiStar key={i} />
        ))}
      </div>
      <p className="mt-4 flex-1 text-sm leading-relaxed text-brand-text">“{r.text}”</p>
      <div className="mt-6 flex items-center gap-3 border-t border-brand-dark/10 pt-5">
        <img src={r.img} alt={r.name} className="h-12 w-12 rounded-full object-cover" />
        <div>
          <p className="font-heading text-base text-brand-dark">{r.name}</p>
          <p className="text-xs text-brand-text">{r.role}</p>
        </div>
      </div>
    </div>
  );
}

export default function Testimonials() {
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
            Client's Feedback
          </p>
          <h2 className="font-heading text-4xl text-brand-dark sm:text-5xl">
            What Our Customers Say
          </h2>
        </motion.div>

        <div className="mt-14">
          <Swiper
            modules={[Autoplay, Pagination]}
            spaceBetween={28}
            slidesPerView={1}
            pagination={{ clickable: true }}
            autoplay={{ delay: 4000 }}
            breakpoints={{ 768: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } }}
            className="!pb-14"
          >
            {reviews.map((r) => (
              <SwiperSlide key={r.name} className="h-auto">
                <Card r={r} />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
}
