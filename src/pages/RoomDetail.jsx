import { useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { HiOutlineUserGroup, HiOutlineHome, HiOutlineEye, HiOutlineCheckCircle } from "react-icons/hi2";
import PageHero from "../components/PageHero";
import { rooms, getRoomBySlug } from "../data/rooms";

export default function RoomDetail() {
  const { slug } = useParams();
  const room = getRoomBySlug(slug);
  const [activeImg, setActiveImg] = useState(0);
  const [form, setForm] = useState({ checkIn: "", checkOut: "", adults: 1, children: 0 });

  if (!room) return <Navigate to="/" replace />;

  const others = rooms.filter((r) => r.slug !== slug);
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    alert(
      `Reservation request for ${room.name}\nCheck-in: ${form.checkIn || "—"}\nCheck-out: ${form.checkOut || "—"}\nAdults: ${form.adults}  Children: ${form.children}`
    );
  };

  return (
    <>
      <PageHero eyebrow="Accommodations" title={room.name} crumb={room.name} bg={room.cover} />

      <section className="bg-white py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-[1.6fr_1fr] lg:px-10">
          <div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="overflow-hidden rounded-3xl"
            >
              <img
                src={room.images[activeImg]}
                alt={room.name}
                className="h-[420px] w-full object-cover"
              />
            </motion.div>
            <div className="mt-4 grid grid-cols-4 gap-3">
              {room.images.map((img, i) => (
                <button
                  key={img}
                  onClick={() => setActiveImg(i)}
                  className={`overflow-hidden rounded-xl border-2 transition-colors ${
                    activeImg === i ? "border-brand-green" : "border-transparent"
                  }`}
                >
                  <img src={img} alt="" className="h-20 w-full object-cover" />
                </button>
              ))}
            </div>

            <div className="mt-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-green">
                From ₹{room.price} / Night
              </p>
              <h2 className="mt-2 font-heading text-3xl text-brand-dark">{room.tagline}</h2>
              <p className="mt-4 text-brand-text">{room.desc}</p>
            </div>

            <div className="mt-10 grid gap-3 rounded-2xl bg-brand-cream p-6 sm:grid-cols-4">
              {[
                { icon: HiOutlineUserGroup, label: `Guests: ${room.details.guests}` },
                { icon: HiOutlineHome, label: `Bedrooms: ${room.details.bedrooms}` },
                { icon: HiOutlineEye, label: room.details.view },
                { icon: HiOutlineHome, label: `Bed: ${room.details.bed}` },
              ].map((d) => (
                <div key={d.label} className="flex items-center gap-2 text-sm text-brand-dark">
                  <d.icon className="text-brand-green" />
                  {d.label}
                </div>
              ))}
            </div>

            <div className="mt-10">
              <h3 className="font-heading text-2xl text-brand-dark">
                What's Included in This Room Package?
              </h3>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {room.included.map((item) => (
                  <div key={item} className="flex items-start gap-2 text-sm text-brand-text">
                    <HiOutlineCheckCircle className="mt-0.5 flex-shrink-0 text-brand-green" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10">
              <h3 className="font-heading text-2xl text-brand-dark">Room Amenities</h3>
              <div className="mt-5 flex flex-wrap gap-3">
                {room.amenities.map((a) => (
                  <span
                    key={a}
                    className="rounded-full bg-brand-green/10 px-4 py-2 text-xs font-medium text-brand-green"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <aside>
            <form
              onSubmit={handleSubmit}
              className="sticky top-28 rounded-3xl bg-brand-green p-7 text-white shadow-xl"
            >
              <h3 className="font-heading text-xl">Reservation Form</h3>
              <div className="mt-6 flex flex-col gap-4">
                <label className="flex flex-col gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
                    Check-in Date *
                  </span>
                  <input
                    type="date"
                    required
                    value={form.checkIn}
                    onChange={update("checkIn")}
                    className="rounded-lg bg-white/10 px-4 py-3 text-sm outline-none ring-1 ring-white/20 focus:ring-brand-gold [color-scheme:dark]"
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
                    Check-out Date *
                  </span>
                  <input
                    type="date"
                    required
                    value={form.checkOut}
                    onChange={update("checkOut")}
                    className="rounded-lg bg-white/10 px-4 py-3 text-sm outline-none ring-1 ring-white/20 focus:ring-brand-gold [color-scheme:dark]"
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
                    Adults
                  </span>
                  <select
                    value={form.adults}
                    onChange={update("adults")}
                    className="rounded-lg bg-white/10 px-4 py-3 text-sm outline-none ring-1 ring-white/20 focus:ring-brand-gold [color-scheme:dark]"
                  >
                    {Array.from({ length: room.details.guests }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
                    Children (below 10)
                  </span>
                  <select
                    value={form.children}
                    onChange={update("children")}
                    className="rounded-lg bg-white/10 px-4 py-3 text-sm outline-none ring-1 ring-white/20 focus:ring-brand-gold [color-scheme:dark]"
                  >
                    {Array.from({ length: 6 }, (_, i) => i).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  className="mt-2 rounded-lg bg-white px-6 py-3.5 text-sm font-semibold text-brand-dark transition-transform hover:scale-105"
                >
                  Reserve Now — ₹{room.price}/night
                </button>
              </div>

              <div className="mt-8 border-t border-white/20 pt-6 text-sm">
                <p className="font-heading text-base">Let's Connect With Us</p>
                <p className="mt-2 text-white/70">Customer Support</p>
                <p className="font-medium">+91 91539 89089</p>
                <p className="mt-2 text-white/70">Need Live Support?</p>
                <p className="font-medium">royallushresort@gmail.com</p>
              </div>
            </form>
          </aside>
        </div>
      </section>

      <section className="bg-brand-cream py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <h3 className="font-heading text-3xl text-brand-dark">Browse Similar Escape</h3>
          <div className="mt-10 grid gap-8 sm:grid-cols-2">
            {others.map((r) => (
              <Link
                key={r.slug}
                to={`/accommodation/${r.slug}`}
                className="group overflow-hidden rounded-3xl bg-white shadow-lg transition-shadow hover:shadow-2xl"
              >
                <div className="h-56 overflow-hidden">
                  <img
                    src={r.cover}
                    alt={r.name}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                </div>
                <div className="p-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-green">
                    From ₹{r.price} / Night
                  </p>
                  <h4 className="mt-2 font-heading text-xl text-brand-dark">{r.name}</h4>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
