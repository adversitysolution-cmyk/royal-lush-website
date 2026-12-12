import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { RollText } from "../ui/ButtonParts";

export default function PoolCTA() {
  const reduceMotion = useReducedMotion();
  return (
    <section
      className="relative overflow-hidden bg-[#362618] bg-cover bg-center px-4 py-20 sm:px-[15px] lg:py-[120px]"
      style={{ backgroundImage: "url('/images/pool-cta-bg.png')" }}
    >
      <div
        className="absolute inset-0 bg-[linear-gradient(rgba(54,38,24,0.5)_0%,rgba(54,38,24,0.72)_48.78%,#362618_100%)]"
        aria-hidden
      />
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.9, ease: "easeOut" }}
        className="relative mx-auto flex max-w-[850px] flex-col items-center text-center"
      >
        <h2 className="max-w-[720px] font-heading text-[36px] leading-[1.2] text-white sm:text-5xl lg:text-[60px] lg:leading-[78px]">
          Refresh Your Senses
          <br />
          Unwind by the Pool
        </h2>
        <p className="mt-[25px] text-base leading-[29.88px] text-white/80 sm:text-lg">
          Escape the everyday and enjoy a refreshing poolside experience at The Royal Lush, Patratu. Whether you want
          <br className="hidden lg:block" /> to take a relaxing swim or spend quality time with your loved ones, make every
          moment by the water special.
        </p>
        <Link
          to="/accommodations/rooms-suites"
          className="btn-cta mt-[45px] inline-flex h-[58px] items-center rounded-full bg-brand-dark px-[30px] text-lg font-medium text-white"
        >
          <RollText>EXPLORE POOL</RollText>
        </Link>
      </motion.div>
    </section>
  );
}
