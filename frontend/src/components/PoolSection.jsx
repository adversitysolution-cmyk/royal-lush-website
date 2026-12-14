import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Keyboard } from "swiper/modules";
import "swiper/css";
import { usePublicData, formatRupees } from "../lib/usePublicData";
import Button from "./ui/Button";

/** Pool passes and party packages, from the admin content manager. */
function poolCards(passes) {
  return passes.map((pass) => pass.kind === "party"
    ? {
      title: pass.name,
      img: pass.image?.url,
      alt: pass.image?.alt || pass.name,
      label: "Private party",
      description: pass.description,
      highlights: pass.highlights ?? [],
      price: formatRupees(pass.flatPrice),
      unit: "per party",
    }
    : {
      title: pass.name,
      img: pass.image?.url,
      alt: pass.image?.alt || pass.name,
      label: "Day pass",
      description: pass.description,
      highlights: pass.highlights ?? [],
      price: formatRupees(pass.adultPrice),
      unit: "per adult, per day",
      childNote: `${formatRupees(pass.childPrice)} per child`,
    });
}

function PoolCard({ p }) {
  return (
    <article data-reveal className="card-hover flex h-full flex-col overflow-hidden rounded-3xl border border-brand-border bg-white">
      <Link to="/swimming-pool" tabIndex={-1} aria-hidden className="relative block aspect-[4/3] overflow-hidden bg-brand-cream">
        {p.img && (
          <img
            src={p.img}
            alt={p.alt}
            width={800}
            height={600}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        )}
        <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-sm font-medium text-brand-heading">
          {p.label}
        </span>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-6">
        <h3 className="font-heading text-2xl leading-9 text-brand-heading">
          <Link
            to="/swimming-pool"
            className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 hover:bg-[length:100%_1px]"
          >
            {p.title}
          </Link>
        </h3>
        {p.description && <p className="line-clamp-2 text-base leading-7 text-brand-text">{p.description}</p>}
        {p.highlights.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {p.highlights.slice(0, 3).map((h) => (
              <li key={h} className="rounded-full bg-brand-cream px-3 py-1 text-sm text-brand-text">{h}</li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-brand-border pt-5">
          <div>
            <p className="text-sm uppercase tracking-[0.08em] text-brand-text">From</p>
            <p className="font-heading text-3xl text-brand-heading">{p.price}</p>
            <p className="text-sm text-brand-text">{p.unit}{p.childNote ? ` · ${p.childNote}` : ""}</p>
          </div>
          <Button as={Link} to="/swimming-pool">View details</Button>
        </div>
      </div>
    </article>
  );
}

export default function PoolSection() {
  const { data, loading, failed, retry } = usePublicData("/api/v1/pool");
  const pools = data ? poolCards(data.passes) : [];
  return (
    <section id="pools" className="bg-brand-green px-4 py-24 sm:px-[15px] lg:py-[140px]">
      <div className="text-center">
        <p className="text-base font-medium uppercase tracking-[0.96px] text-white">Discover Our Pools</p>
        <h2 className="mt-1.5 font-heading text-[36px] uppercase leading-[1.2] text-white sm:text-5xl lg:text-[60px] lg:leading-[78px]">
          Swimming Pool &amp; Relaxation
        </h2>
      </div>

      <div className="mx-auto mt-14 max-w-[1286px]">
        {loading && <p role="status" className="text-center text-white">Loading pool details…</p>}
        {failed && (
          <div className="text-center text-white">
            <p role="alert">Pool details are temporarily unavailable.</p>
            <button type="button" className="mt-2 underline" onClick={retry}>Try again</button>
          </div>
        )}
        {!loading && !failed && pools.length === 0 && <p className="text-center text-white">Pool details will appear here soon.</p>}
        {pools.length > 0 && pools.length <= 2 && (
          <ul className="mx-auto grid max-w-[900px] gap-6 sm:grid-cols-2">
            {pools.map((p, i) => (
              <li key={`${p.title}-${i}`} className="flex">
                <PoolCard p={p} />
              </li>
            ))}
          </ul>
        )}
        {pools.length > 2 && <Swiper
          modules={[A11y, Keyboard]}
          loop={pools.length > 3}
          speed={700}
          spaceBetween={24}
          slidesPerView={1.15}
          grabCursor
          keyboard={{ enabled: true, onlyInViewport: true }}
          breakpoints={{ 640: { slidesPerView: 2.1 }, 900: { slidesPerView: 3 } }}
          className="!-mb-10 !-mt-3 !px-1 !pb-10 !pt-3"
        >
          {pools.map((p, i) => (
            <SwiperSlide key={`${p.title}-${i}`} className="!h-auto">
              <PoolCard p={p} />
            </SwiperSlide>
          ))}
        </Swiper>}
      </div>
    </section>
  );
}
