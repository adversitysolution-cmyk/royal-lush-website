import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  HiOutlineSun,
  HiOutlineSparkles,
  HiOutlineCog,
  HiOutlineHeart,
  HiOutlineUserGroup,
} from "react-icons/hi2";
import Counter from "../components/Counter";
import PageHero from "../components/PageHero";

const amenities = [
  { icon: HiOutlineSun, title: "Swimming Pool", desc: "Relax, refresh and unwind by the pool while enjoying a peaceful and refreshing atmosphere." },
  { icon: HiOutlineSparkles, title: "Laundry Service", desc: "Enjoy convenient laundry services to help make your stay comfortable and hassle-free." },
  { icon: HiOutlineCog, title: "Modern Facilities", desc: "Experience added convenience with thoughtfully designed facilities for a comfortable stay." },
  { icon: HiOutlineHeart, title: "Fitness & Wellness", desc: "Make time for your well-being and enjoy a refreshing break during your visit." },
  { icon: HiOutlineUserGroup, title: "Guest Assistance", desc: "Our team is here to assist with your queries and help make your stay smooth and pleasant." },
];

const experience = [
  { no: "01", title: "Relax & Unwind", desc: "Take a refreshing break from your daily routine and enjoy peaceful moments by the swimming pool in a relaxing resort atmosphere." },
  { no: "02", title: "Refreshing Pool Experience", desc: "Dive into crystal-clear waters designed for comfort, fun and relaxation at any time of day." },
  { no: "03", title: "Fun with Family & Friends", desc: "Share joyful poolside moments with the people who matter most, in a safe and welcoming setting." },
  { no: "04", title: "Your Leisure, Your Way", desc: "Whether it's a quiet swim or a lively pool party, enjoy the pool exactly the way you like it." },
];

const avatars = [
  "/images/city-tour-experience-avater-1.png",
  "/images/city-tour-experience-avater-2.png",
  "/images/city-tour-experience-avater-3.png",
];

export default function PoolPage() {
  return (
    <>
      <PageHero
        eyebrow="Relax & Refresh By The Pool"
        title="Swimming Pool & Relaxation"
        crumb="Swimming Pools"
        bg="/images/classic-rectangle-pools1-1.jpg"
      />

      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-2">
            {[
              { title: "Daily Swimming", img: "/images/classic-rectangle-pools1-1.jpg", price: "₹500 / adult / day · ₹400 / child / day", tag: "50 Persons" },
              { title: "Pool Parties", img: "/images/69b1dce7fe62ffb19c99850d_1773264025308-1.jpg", price: "From ₹25,000 per day", tag: "Group package" },
            ].map((p, i) => (
              <motion.div
                key={p.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.6 }}
                className="group relative h-96 overflow-hidden rounded-3xl"
              >
                <img
                  src={p.img}
                  alt={p.title}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-7 text-white">
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs backdrop-blur-sm">
                    {p.tag}
                  </span>
                  <h3 className="mt-3 font-heading text-2xl">{p.title}</h3>
                  <p className="mt-1 text-xs text-white/70">
                    Industrial Area, Patratu, Jharkhand - 829119
                  </p>
                  <p className="mt-2 text-sm font-semibold text-brand-gold">{p.price}</p>
                  <Link
                    to="/contact"
                    className="mt-4 inline-block rounded-full bg-white px-6 py-2.5 text-xs font-semibold text-brand-dark"
                  >
                    EXPLORE NOW
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-brand-cream py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
              Amenities & Services
            </p>
            <h2 className="font-heading text-4xl text-brand-dark sm:text-5xl">
              Refresh Your Senses
            </h2>
          </motion.div>

          <div className="mt-14 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {amenities.map((a, i) => (
              <motion.div
                key={a.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: (i % 5) * 0.1, duration: 0.5 }}
                className="flex flex-col items-center gap-3 rounded-2xl bg-white p-6 text-center shadow-sm"
              >
                <a.icon className="text-3xl text-brand-green" />
                <h3 className="font-heading text-base text-brand-dark">{a.title}</h3>
                <p className="text-xs text-brand-text">{a.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="grid items-center gap-16 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
                Your Poolside Experience
              </p>
              <h2 className="font-heading text-4xl text-brand-dark sm:text-5xl">
                Refresh Yourself by the Pool
              </h2>

              <div className="mt-10 flex flex-col gap-8">
                {experience.map((e) => (
                  <div key={e.no} className="flex gap-5">
                    <span className="font-heading text-2xl text-brand-green">{e.no}</span>
                    <div>
                      <h3 className="font-heading text-lg text-brand-dark">{e.title}</h3>
                      <p className="mt-1 text-sm text-brand-text">{e.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="relative overflow-hidden rounded-3xl"
            >
              <img
                src="/images/69b1dce7fe62ffb19c99850d_1773264025308-1.jpg"
                alt="Poolside at The Royal Lush"
                className="h-full w-full object-cover"
              />
              <div className="absolute bottom-6 left-6 flex items-center gap-4 rounded-2xl bg-white/90 px-6 py-4 backdrop-blur-sm">
                <div className="flex -space-x-3">
                  {avatars.map((a) => (
                    <img key={a} src={a} alt="" className="h-10 w-10 rounded-full border-2 border-white object-cover" />
                  ))}
                </div>
                <div>
                  <p className="font-heading text-xl text-brand-dark">
                    <Counter target={12} suffix="K+" />
                  </p>
                  <p className="text-xs text-brand-text">Happy Customers</p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section
        className="relative bg-fixed bg-cover bg-center py-28"
        style={{ backgroundImage: "url('/images/classic-rectangle-pools1-1.jpg')" }}
      >
        <div className="absolute inset-0 bg-brand-dark/80" />
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative z-10 mx-auto max-w-2xl px-6 text-center"
        >
          <h2 className="font-heading text-4xl text-white sm:text-5xl">
            Refresh Your Senses, Unwind by the Pool
          </h2>
          <p className="mt-5 text-white/70">
            Escape the everyday and enjoy a refreshing poolside experience at The Royal Lush,
            Patratu. Whether you want to take a relaxing swim or spend quality time with your
            loved ones, make every moment by the water special.
          </p>
          <Link
            to="/contact"
            className="mt-8 inline-block rounded-full bg-white px-10 py-4 text-sm font-semibold tracking-wide text-brand-dark transition-transform hover:scale-105"
          >
            EXPLORE POOL
          </Link>
        </motion.div>
      </section>
    </>
  );
}
