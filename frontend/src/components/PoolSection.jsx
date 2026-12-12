import { useState } from "react";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Keyboard } from "swiper/modules";
import { HiOutlineHeart, HiHeart } from "react-icons/hi";
import { HiOutlineMapPin } from "react-icons/hi2";
import { PiBuildings } from "react-icons/pi";
import "swiper/css";

const pools = [
  {
    title: "Daily Swimming",
    img: "/images/classic-rectangle-pools1-1.jpg",
    tag: "50 Persons",
    price: "₹500 / adult / day · ₹400 / child / day",
  },
  {
    title: "Pool Parties",
    img: "/images/69b1dce7fe62ffb19c99850d_1773264025308-1.jpg",
    tag: "Group package",
    price: "₹25,000",
    big: true,
  },
];

function PoolCard({ p }) {
  const [liked, setLiked] = useState(false);
  return (
    <article data-reveal className="card-hover group border border-brand-border bg-white p-2">
      <div className="px-4 pb-5 pt-[19px] sm:px-[17px]">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-heading text-2xl leading-9 text-brand-heading">
            <Link
              to="/swimming-pool"
              className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 hover:bg-[length:100%_1px]"
            >
              {p.title}
            </Link>
          </h3>
          <button
            type="button"
            onClick={() => setLiked((v) => !v)}
            aria-label={liked ? `Remove ${p.title} from wishlist` : `Add ${p.title} to wishlist`}
            aria-pressed={liked}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand-border bg-brand-cream text-brand-text transition-colors hover:text-brand-dark"
          >
            {liked ? <HiHeart className="text-[#c97a4f]" /> : <HiOutlineHeart />}
          </button>
        </div>
        <p className="mt-3 flex items-center gap-2 text-base text-brand-text">
          <PiBuildings className="text-brand-heading" aria-hidden /> {p.tag}
        </p>
        <p className="mt-2 flex items-center gap-2 text-lg text-brand-text">
          <HiOutlineMapPin className="shrink-0 text-brand-heading" aria-hidden /> Industrial Area Patratu Jharkhand - 829119
        </p>
      </div>

      <Link to="/swimming-pool" className="relative block overflow-hidden rounded-[18px]" tabIndex={-1} aria-hidden>
        <img
          src={p.img}
          alt=""
          loading="lazy"
          className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <span className="absolute bottom-[15px] left-4 flex items-baseline gap-1.5 bg-[rgba(9,9,11,0.4)] px-[17px] py-1 text-base text-white backdrop-blur-sm">
          From <span className={p.big ? "font-heading text-2xl" : ""}>{p.price}</span>
        </span>
      </Link>
    </article>
  );
}

export default function PoolSection() {
  return (
    <section id="pools" className="bg-brand-green px-4 py-24 sm:px-[15px] lg:py-[140px]">
      <div className="text-center">
        <p className="text-base font-medium uppercase tracking-[0.96px] text-white">Discover Our Pools</p>
        <h2 className="mt-1.5 font-heading text-[36px] uppercase leading-[1.2] text-white sm:text-5xl lg:text-[60px] lg:leading-[78px]">
          Swimming Pool &amp; Relaxation
        </h2>
      </div>

      <div className="mx-auto mt-14 max-w-[1286px]">
        <Swiper
          modules={[A11y, Keyboard]}
          loop
          speed={1000}
          spaceBetween={40}
          slidesPerView={1}
          keyboard={{ enabled: true, onlyInViewport: true }}
          breakpoints={{ 768: { slidesPerView: 2 } }}
          className="!-mb-10 !-mt-3 !px-1 !pb-10 !pt-3"
        >
          {[...pools, ...pools].map((p, i) => (
            <SwiperSlide key={`${p.title}-${i}`}>
              <PoolCard p={p} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}
