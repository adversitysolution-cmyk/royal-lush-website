import { motion, useReducedMotion } from "framer-motion";
import { PiPhoneCall, PiMapPinLine, PiEnvelopeOpen, PiClock } from "react-icons/pi";

const linkClass = "transition-colors hover:text-brand-heading";

const cards = [
  {
    icon: PiPhoneCall,
    title: "Call Us:",
    body: (
      <ul className="flex flex-col gap-[5px]">
        <li>
          <a href="tel:+919153989089" className={linkClass}>
            +91 91539 89089
          </a>
        </li>
        <li>
          <a href="tel:+917033111117" className={linkClass}>
            +91 70331 11117
          </a>
        </li>
      </ul>
    ),
  },
  {
    icon: PiMapPinLine,
    title: "Address:",
    body: (
      <address className="max-w-[170px] not-italic leading-[27px]">Industrial Area Patratu Jharkhand - 829119</address>
    ),
  },
  {
    icon: PiEnvelopeOpen,
    title: "Email Address:",
    body: (
      <a href="mailto:royallushresort@gmail.com" className={`${linkClass} break-all`}>
        royallushresort@gmail.com
      </a>
    ),
  },
  {
    icon: PiClock,
    title: "Working Hours:",
    body: (
      <ul className="flex flex-col gap-[5px]">
        <li>Mon - Sun: 6am to 8pm</li>
        <li>Saturday: 8am to 4pm</li>
      </ul>
    ),
  },
];

export default function ContactInfo() {
  const reduceMotion = useReducedMotion();
  return (
    <section
      className="bg-white bg-[length:auto_260px] bg-bottom bg-no-repeat px-4 pb-[240px] sm:px-[15px] lg:h-[420px] lg:bg-cover lg:bg-left-top lg:pb-0"
      style={{ backgroundImage: "url('/images/contact-bg-3.webp')" }}
    >
      <ul className="mx-auto grid max-w-[1290px] gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-[55px]">
        {cards.map((c, i) => (
          <motion.li
            key={c.title}
            initial={reduceMotion ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.12, duration: 0.7, ease: "easeOut" }}
            className={`min-h-[178px] lg:pr-[55px] ${i < cards.length - 1 ? "lg:border-r lg:border-[rgba(54,38,24,0.1)]" : ""}`}
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#f3f1ef]">
              <c.icon aria-hidden className="text-[28px] text-brand-dark" />
            </span>
            <h2 className="mt-2.5 font-heading text-[28px] leading-[38.4px] text-brand-heading sm:text-[32px]">{c.title}</h2>
            <div className="mt-3 text-lg leading-[27px] text-brand-text">{c.body}</div>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
