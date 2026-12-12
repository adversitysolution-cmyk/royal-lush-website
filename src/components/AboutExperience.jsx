import { motion } from "framer-motion";
import Counter from "./Counter";
import RotatingBadge from "./RotatingBadge";

const points = [
  "Comfortable Stays with Modern Amenities",
  "A Perfect Destination for Family Getaways",
  "Memorable Moments with Warm Hospitality",
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7 } },
};

export default function AboutExperience() {
  return (
    <section id="about" className="relative overflow-hidden bg-white py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="mx-auto max-w-3xl text-center"
        >
          <motion.p variants={fadeUp} className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
            The Royal Lush
          </motion.p>
          <motion.h2 variants={fadeUp} className="font-heading text-4xl leading-tight text-brand-green sm:text-5xl">
            Experience Luxury &amp; Comfort with Moments Designed Around You
          </motion.h2>
        </motion.div>

        <div className="mt-16 grid items-center gap-8 lg:grid-cols-[0.8fr_1.1fr_0.8fr]">
          <motion.img
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            src="/images/WhatsApp-Image-2026-08-31-at-3.38.27-PM.jpeg"
            alt="Pool at The Royal Lush"
            className="h-[420px] w-full rounded-3xl object-cover shadow-xl"
          />

          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.3 }}
          >
            <motion.p variants={fadeUp} className="text-brand-text">
              Discover the perfect blend of comfort, elegance, and warm hospitality at The
              Royal Lush. Whether you're planning a relaxing getaway, a family vacation, or a
              special celebration, we make every stay a memorable experience.
            </motion.p>

            <motion.ul variants={fadeUp} className="mt-6 flex flex-col gap-3">
              {points.map((p) => (
                <li key={p} className="flex items-center gap-3 text-brand-dark">
                  <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-brand-green text-xs text-white">
                    ✓
                  </span>
                  {p}
                </li>
              ))}
            </motion.ul>

            <motion.div variants={fadeUp} className="mt-8 flex gap-14 border-t border-brand-dark/10 pt-8">
              <div>
                <p className="font-heading text-4xl text-brand-dark">
                  <Counter target={15} suffix="+" />
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-brand-text">
                  Luxury Rooms
                </p>
              </div>
              <div>
                <p className="font-heading text-4xl text-brand-dark">
                  <Counter target={1.2} suffix="K+" duration={1.2} decimals={1} />
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-brand-text">
                  Satisfied Visitors
                </p>
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="relative"
          >
            <img
              src="/images/WhatsApp-Image-2026-08-31-at-3.38.27-PM-2.jpeg"
              alt="Guests at The Royal Lush"
              className="h-[420px] w-full rounded-3xl object-cover shadow-xl"
            />
            <div className="absolute -bottom-8 -left-8 hidden sm:block">
              <RotatingBadge className="bg-white rounded-full shadow-lg" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
