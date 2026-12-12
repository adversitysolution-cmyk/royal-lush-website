import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { PiArmchairLight, PiCookingPotLight, PiTreeLight, PiUsersThreeLight } from "react-icons/pi";

const features = [
  {
    no: "01",
    icon: PiArmchairLight,
    title: "Comfortable Stays",
    desc: "Enjoy spacious, well-furnished rooms with modern amenities, designed for a relaxing and comfortable stay.",
  },
  {
    no: "02",
    icon: PiCookingPotLight,
    title: "Delicious Dining",
    desc: "Savour delicious meals in a welcoming atmosphere, perfect for sharing memorable moments with family and friends.",
  },
  {
    no: "03",
    icon: PiTreeLight,
    title: "Beautiful Surroundings",
    desc: "Enjoy peaceful surroundings and refreshing greenery at The Royal Lush, the perfect setting to unwind and make beautiful memories.",
  },
  {
    no: "04",
    icon: PiUsersThreeLight,
    title: "Memorable Family Stays",
    desc: "Create special memories with your loved ones, where comfort, warm hospitality and togetherness make every stay special.",
  },
];

const avatars = [
  "/images/rohit.png",
  "/images/nitish.png",
  "/images/arobindu-sarkar.png",
  "/images/imran.png",
];

function FeatureCard({ f, i, dark }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, delay: i * 0.12 }}
      className={`group relative overflow-hidden rounded-2xl p-8 transition-transform hover:-translate-y-1 ${
        dark ? "bg-brand-green text-white" : "bg-white text-brand-dark border border-brand-dark/10"
      }`}
    >
      <div className="flex items-start justify-between">
        <f.icon className={`text-4xl ${dark ? "text-white" : "text-brand-dark"}`} />
        <span className={`font-heading text-4xl ${dark ? "text-white/20" : "text-brand-cream"}`}>
          {f.no}
        </span>
      </div>
      <h3 className="mt-6 font-heading text-xl">{f.title}</h3>
      <p className={`mt-3 text-sm ${dark ? "text-white/70" : "text-brand-text"}`}>{f.desc}</p>
      <Link
        to="/about"
        className={`mt-5 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider ${dark ? "text-brand-gold" : "text-brand-green"}`}
      >
        Read More <span aria-hidden>→</span>
      </Link>
    </motion.div>
  );
}

export default function WhyChooseUs() {
  return (
    <section className="bg-white py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
            Why The Royal Lush Special?
          </p>
          <h2 className="font-heading text-4xl text-brand-dark sm:text-5xl">
            Experience Luxury, Comfort &amp; Warm Hospitality at The Royal Lush
          </h2>
        </motion.div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-1 lg:row-span-1">
            <FeatureCard f={features[0]} i={0} dark={false} />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="flex flex-col justify-center gap-4 rounded-2xl bg-brand-cream p-8 lg:col-span-1"
          >
            <div className="flex -space-x-3">
              {avatars.map((a) => (
                <img key={a} src={a} alt="" className="h-10 w-10 rounded-full border-2 border-white object-cover" />
              ))}
            </div>
            <p className="font-heading text-xl leading-snug text-brand-dark">More Than Just a Stay.</p>
            <p className="text-sm text-brand-text">A Place for Family, Friends and Unforgettable Moments.</p>
          </motion.div>

          {features.slice(1).map((f, i) => (
            <div key={f.no} className="lg:col-span-1">
              <FeatureCard f={f} i={i + 2} dark={(i + 1) % 2 === 1} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
