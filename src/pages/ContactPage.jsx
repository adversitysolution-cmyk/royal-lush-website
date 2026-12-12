import { useState } from "react";
import { motion } from "framer-motion";
import { HiOutlinePhone, HiOutlineMapPin, HiOutlineEnvelope, HiOutlineClock } from "react-icons/hi2";
import PageHero from "../components/PageHero";

const infoCards = [
  {
    icon: HiOutlinePhone,
    title: "Call Us",
    lines: ["+91 91539 89089", "+91 70331 11117"],
  },
  {
    icon: HiOutlineMapPin,
    title: "Address",
    lines: ["Industrial Area, Patratu", "Jharkhand - 829119"],
  },
  {
    icon: HiOutlineEnvelope,
    title: "Email Address",
    lines: ["royallushresort@gmail.com"],
  },
  {
    icon: HiOutlineClock,
    title: "Working Hours",
    lines: ["Mon - Sun: 6am to 8pm", "Saturday: 8am to 4pm"],
  },
];

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [sent, setSent] = useState(false);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <>
      <PageHero eyebrow="24/7 Customer Support" title="Get in Touch" crumb="Contact" />

      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="text-brand-text">
              Have questions or need assistance? Our friendly team is here to help. Reach out
              anytime — we're just a click away.
            </p>
          </motion.div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {infoCards.map((c, i) => (
              <motion.div
                key={c.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.6 }}
                className="rounded-2xl bg-brand-cream p-7 text-center"
              >
                <c.icon className="mx-auto text-3xl text-brand-green" />
                <h3 className="mt-4 font-heading text-lg text-brand-dark">{c.title}</h3>
                {c.lines.map((l) => (
                  <p key={l} className="mt-1 text-sm text-brand-text">
                    {l}
                  </p>
                ))}
              </motion.div>
            ))}
          </div>

          <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_1fr]">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="overflow-hidden rounded-3xl"
            >
              <iframe
                title="The Royal Lush location"
                className="h-full min-h-[420px] w-full"
                loading="lazy"
                src="https://www.google.com/maps?q=Industrial+Area+Patratu+Jharkhand+829119&output=embed"
              />
            </motion.div>

            <motion.form
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              onSubmit={handleSubmit}
              className="rounded-3xl bg-brand-green p-8 text-white"
            >
              <h3 className="font-heading text-2xl">Send Us a Message</h3>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <input
                  required
                  type="text"
                  placeholder="Enter your name"
                  value={form.name}
                  onChange={update("name")}
                  className="rounded-lg bg-white/10 px-4 py-3 text-sm outline-none ring-1 ring-white/20 placeholder:text-white/50 focus:ring-brand-gold"
                />
                <input
                  required
                  type="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={update("email")}
                  className="rounded-lg bg-white/10 px-4 py-3 text-sm outline-none ring-1 ring-white/20 placeholder:text-white/50 focus:ring-brand-gold"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={form.phone}
                  onChange={update("phone")}
                  className="rounded-lg bg-white/10 px-4 py-3 text-sm outline-none ring-1 ring-white/20 placeholder:text-white/50 focus:ring-brand-gold"
                />
                <input
                  type="text"
                  placeholder="Subject"
                  value={form.subject}
                  onChange={update("subject")}
                  className="rounded-lg bg-white/10 px-4 py-3 text-sm outline-none ring-1 ring-white/20 placeholder:text-white/50 focus:ring-brand-gold"
                />
              </div>
              <textarea
                required
                rows={5}
                placeholder="Enter your message..."
                value={form.message}
                onChange={update("message")}
                className="mt-4 w-full rounded-lg bg-white/10 px-4 py-3 text-sm outline-none ring-1 ring-white/20 placeholder:text-white/50 focus:ring-brand-gold"
              />
              <button
                type="submit"
                className="mt-5 w-full rounded-lg bg-white px-6 py-3.5 text-sm font-semibold text-brand-dark transition-transform hover:scale-105"
              >
                Send Message
              </button>
              {sent && (
                <p className="mt-3 text-sm text-brand-gold">
                  Thanks! Your message has been noted (demo form — not wired to a backend).
                </p>
              )}
            </motion.form>
          </div>
        </div>
      </section>
    </>
  );
}
