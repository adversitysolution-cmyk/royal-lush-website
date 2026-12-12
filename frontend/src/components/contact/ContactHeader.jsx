import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";

export default function ContactHeader() {
  const reduceMotion = useReducedMotion();
  const fadeUp = (delay) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 30 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay, ease: "easeOut" },
  });

  return (
    <section className="relative overflow-hidden bg-[#f3f1ef] px-4 pb-20 pt-16 sm:px-[15px] lg:h-[472px] lg:pb-0 lg:pt-[105px]">
      {/* Oversized watermark text behind the heading */}
      <p
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-[70px] select-none text-center font-heading text-[64px] uppercase leading-[1.3] text-[rgba(54,38,24,0.05)] sm:text-[96px] lg:top-[121px] lg:text-[148px] lg:leading-[192.4px]"
      >
        24/7 Customer Support
      </p>

      <div className="relative mx-auto flex max-w-[1290px] flex-col items-center text-center">
        <motion.h1
          {...fadeUp(0)}
          className="font-heading text-[40px] leading-[1.2] text-brand-heading sm:text-5xl lg:text-[60px] lg:leading-[78px]"
        >
          Get in Touch
        </motion.h1>
        <motion.div {...fadeUp(0.15)} className="mt-2.5 max-w-[740px] text-base leading-[29.88px] text-brand-text sm:text-lg">
          <p>Have questions or need assistance?</p>
          <p className="mt-[27px]">Our friendly team is here to help. Reach out anytime — we’re just a click away.</p>
        </motion.div>
        <motion.nav {...fadeUp(0.3)} aria-label="Breadcrumb" className="mt-[47px]">
          <ol className="flex items-center gap-[13px] rounded-[28px] bg-white px-5 pb-[5px] pt-1.5 text-base font-medium uppercase leading-[30px] text-brand-heading">
            <li>
              <Link to="/" className="hover:text-brand-dark">
                Home
              </Link>
            </li>
            <li aria-hidden className="h-0.5 w-3.5 bg-[#d9d9d9]" />
            <li aria-current="page" className="text-brand-dark">
              Contact
            </li>
          </ol>
        </motion.nav>
      </div>
    </section>
  );
}
