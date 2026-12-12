import { motion, useReducedMotion } from "framer-motion";
import { PiSwimmingPool, PiWashingMachine, PiElevator, PiBarbell } from "react-icons/pi";
import { Ri24HoursLine } from "react-icons/ri";
import { RevealText } from "../SectionHeading";
import Eyebrow from "./Eyebrow";

const facilities = [
  { icon: PiSwimmingPool, title: "Swimming Pool", desc: "Relax, refresh and unwind by the pool while enjoying a peaceful and refreshing atmosphere." },
  { icon: PiWashingMachine, title: "Laundry Service", desc: "Enjoy convenient laundry services to help make your stay comfortable and hassle-free." },
  { icon: PiElevator, title: "Modern Facilities", desc: "Experience added convenience with thoughtfully designed facilities for a comfortable stay." },
  { icon: PiBarbell, title: "Fitness & Wellness", desc: "Make time for your well-being and enjoy a refreshing break during your visit." },
  { icon: Ri24HoursLine, title: "Guest Assistance", desc: "Our team is here to assist with your queries and help make your stay smooth and pleasant." },
];

export default function PoolFacilities() {
  const reduceMotion = useReducedMotion();
  return (
    <section className="px-4 py-24 sm:px-[15px] lg:py-[140px]">
      <div className="mx-auto max-w-[1290px]">
        <ul className="grid grid-cols-1 gap-[23px] min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {facilities.map((f, i) => (
            <motion.li
              key={f.title}
              initial={reduceMotion ? false : { opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ delay: i * 0.12, duration: 0.7, ease: "easeOut" }}
              className={`flex min-h-[275px] flex-col items-center border border-brand-cream bg-brand-cream py-[30px] text-center ${
                i % 2 ? "px-5" : "px-2.5"
              }`}
            >
              <f.icon className="h-[50px] w-[50px] text-brand-dark" aria-hidden />
              <h3 className="mt-[21px] font-heading text-2xl leading-[28.8px] text-brand-heading">{f.title}</h3>
              <p className="mt-1 max-w-[218px] text-base leading-[26.56px] text-brand-text">{f.desc}</p>
            </motion.li>
          ))}
        </ul>

        <div className="mt-20 flex flex-col items-center text-center lg:mt-[144px]">
          <Eyebrow>Amenities &amp; Services</Eyebrow>
          <RevealText
            lines={["REFRESH YOUR SENSES", "RELAX, RECHARGE & REJUVENATE"]}
            className="mt-1 font-heading text-[32px] leading-[1.3] text-brand-heading sm:text-5xl lg:text-[60px] lg:leading-[78px] [&>span+span]:mt-4 lg:[&>span+span]:mt-[30px]"
          />
        </div>
      </div>
    </section>
  );
}
