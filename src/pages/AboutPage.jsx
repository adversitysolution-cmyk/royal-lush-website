import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { HiOutlineHome, HiOutlineSparkles, HiOutlineHeart, HiChevronDown } from "react-icons/hi2";
import PageHero from "../components/PageHero";

const pillars = [
  { icon: HiOutlineHome, title: "Comfort & Relaxation", desc: "Enjoy comfortable accommodation, a relaxing atmosphere and thoughtfully designed spaces for a pleasant stay." },
  { icon: HiOutlineSparkles, title: "Modern Amenities", desc: "Make the most of your stay with convenient facilities designed to support your comfort and relaxation." },
  { icon: HiOutlineHeart, title: "Warm Hospitality", desc: "Our team is dedicated to providing friendly assistance and attentive service throughout your visit." },
];

const faqs = [
  {
    q: "Will I receive a booking confirmation?",
    a: "Yes! Once your booking is successfully completed, you will receive a confirmation via email or SMS to your registered contact details. The confirmation will include your booking reference number and all the important details of your reservation. If you do not receive it, please check your spam or junk folder or contact our customer support team for assistance.",
  },
  {
    q: "Can I cancel or change my booking?",
    a: "Yes, you can cancel or change your booking, subject to our booking policy. Please contact our customer support team or visit the Manage Booking section for assistance.",
  },
  {
    q: "What payment methods are accepted?",
    a: "We accept multiple payment methods, including credit cards, debit cards, UPI, net banking, and digital wallets, depending on availability. You can view the available options during checkout.",
  },
  {
    q: "What time is check-in and check-out?",
    a: "Our standard check-in and check-out times depend on the property and booking type. Please refer to your booking confirmation for the exact timings. If you require an early check-in or late check-out, please contact us in advance. These requests are subject to availability and may incur additional charges.",
  },
  {
    q: "Is my payment information secure?",
    a: "Yes, we prioritize the security of your payment information and use appropriate safeguards to help protect your transactions. For your safety, always make payments through our official website and never share your PIN or OTP with anyone.",
  },
];

function FaqItem({ item, index, open, onToggle }) {
  const isOpen = open === index;
  return (
    <div className="border-b border-brand-dark/10 py-5">
      <button
        onClick={() => onToggle(isOpen ? null : index)}
        className="flex w-full items-center justify-between gap-4 text-left"
      >
        <span className="flex items-center gap-4">
          <span className="font-heading text-sm text-brand-green">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="font-heading text-lg text-brand-dark">{item.q}</span>
        </span>
        <HiChevronDown
          className={`flex-shrink-0 text-xl text-brand-green transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      <motion.div
        initial={false}
        animate={{ height: isOpen ? "auto" : 0, opacity: isOpen ? 1 : 0 }}
        className="overflow-hidden"
      >
        <p className="mt-3 pl-9 pr-8 text-sm leading-relaxed text-brand-text">{item.a}</p>
      </motion.div>
    </div>
  );
}

export default function AboutPage() {
  const [open, setOpen] = useState(0);

  return (
    <>
      <PageHero eyebrow="About The Royal Lush" title="Where Luxury Meets Timeless Elegance" crumb="About Us" />

      <section className="bg-white py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-16 px-6 lg:grid-cols-2 lg:px-10">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="relative"
          >
            <img
              src="/images/reception-image.png"
              alt="The Royal Lush reception"
              className="w-full rounded-3xl object-cover shadow-xl"
            />
            <img
              src="/images/circle-image.png"
              alt=""
              className="absolute -bottom-10 -right-6 w-40 animate-spin-slow rounded-full border-8 border-white shadow-xl"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
              Discover The Royal Lush
            </p>
            <h2 className="font-heading text-4xl leading-tight text-brand-dark sm:text-5xl">
              Experience Luxury and Comfort
            </h2>
            <p className="mt-6 text-brand-text">
              Discover a perfect blend of comfort, elegant stays and warm hospitality at The
              Royal Lush, Patratu.
            </p>
            <p className="mt-4 italic text-brand-green">— At The Royal Lush</p>
            <Link
              to="/accommodations/rooms-suites"
              className="mt-8 inline-block rounded-full bg-brand-dark px-8 py-4 text-sm font-semibold text-white transition-transform hover:scale-105"
            >
              EXPLORE MORE
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="bg-brand-cream py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
              Why Choose Us
            </p>
            <h2 className="font-heading text-4xl text-brand-dark sm:text-5xl">
              Why Choose The Royal Lush
            </h2>
            <p className="mt-5 text-brand-text">
              Experience the perfect blend of comfort, warm hospitality and modern amenities at
              The Royal Lush, Patratu. From relaxing stays to memorable dining experiences, we
              strive to make every visit comfortable and enjoyable.
            </p>
          </motion.div>

          <div className="mt-14 grid gap-8 sm:grid-cols-3">
            {pillars.map((p, i) => (
              <motion.div
                key={p.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.6 }}
                className="rounded-2xl bg-white p-8 text-center shadow-sm"
              >
                <p.icon className="mx-auto text-4xl text-brand-green" />
                <h3 className="mt-4 font-heading text-xl text-brand-dark">{p.title}</h3>
                <p className="mt-3 text-sm text-brand-text">{p.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section
        className="relative bg-fixed bg-cover bg-center py-28"
        style={{ backgroundImage: "url('/images/story-3.png')" }}
      >
        <div className="absolute inset-0 bg-brand-dark/80" />
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative z-10 mx-auto max-w-2xl px-6 text-center"
        >
          <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-gold">
            Your Perfect Getaway Awaits
          </p>
          <h2 className="font-heading text-4xl text-white sm:text-5xl">
            Ready for a Relaxing Stay?
          </h2>
          <p className="mt-5 text-white/70">
            Escape the everyday and experience comfort, warm hospitality and memorable moments at
            The Royal Lush, Patratu. Plan your visit and let us make your stay truly special.
          </p>
          <Link
            to="/accommodations/rooms-suites"
            className="mt-8 inline-block rounded-full bg-white px-10 py-4 text-sm font-semibold tracking-wide text-brand-dark transition-transform hover:scale-105"
          >
            BOOK YOUR STAY NOW
          </Link>
        </motion.div>
      </section>

      <section className="bg-white py-24">
        <div className="mx-auto max-w-3xl px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-12 text-center"
          >
            <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
              General Questions
            </p>
            <h2 className="font-heading text-4xl text-brand-dark">Frequently Asked Question</h2>
          </motion.div>

          <div>
            {faqs.map((f, i) => (
              <FaqItem key={f.q} item={f} index={i} open={open} onToggle={setOpen} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
