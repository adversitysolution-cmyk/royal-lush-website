import { useState } from "react";
import { PiHeartFill, PiHeartLight } from "react-icons/pi";
import SectionHeading from "../SectionHeading";
import { container } from "./shared";

const packages = [
  {
    id: "wedding-venue",
    title: "Wedding Venue Package (1-3 Days)",
    price: "350,000",
    period: "1 Day Group Package",
    img: "/images/pexels-thevisionaryvows-32994497-scaled.jpg",
  },
];

function PackageCard({ pkg }) {
  const [saved, setSaved] = useState(false);
  return (
    <article data-reveal className="card-hover group min-w-0 border border-brand-border bg-white">
      <div className="relative">
        <img
          src={pkg.img}
          alt="Banquet lawn set for a wedding with floral centrepieces"
          loading="lazy"
          className="aspect-[3/2] w-full object-cover"
        />
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? `Remove ${pkg.title} from wishlist` : `Add ${pkg.title} to wishlist`}
          onClick={() => setSaved((s) => !s)}
          className="absolute right-3 top-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl text-brand-copper transition-transform hover:scale-105"
        >
          {saved ? <PiHeartFill aria-hidden /> : <PiHeartLight aria-hidden />}
        </button>
      </div>
      <div className="p-6">
        <div className="border-b border-brand-border pb-[51px]">
          <h3 className="truncate font-heading text-2xl leading-9 text-brand-heading" title={pkg.title}>
            <a href="#banquet-availability" className="hover:underline">
              {pkg.title}
            </a>
          </h3>
        </div>
        <p className="mt-[17px] flex flex-wrap items-baseline gap-x-1.5 text-base text-brand-text">
          From
          <span className="font-heading text-2xl leading-10 text-brand-heading">₹{pkg.price}</span>
          <span className="font-heading text-sm text-brand-heading">/ {pkg.period}</span>
        </p>
        <a
          href="#banquet-availability"
          className="mt-[18px] inline-flex rounded-lg bg-[#20583f] px-6 py-3 text-sm font-semibold leading-[23px] text-white transition-colors hover:bg-brand-dark"
        >
          Book venue
        </a>
      </div>
    </article>
  );
}

export default function VenuePackages() {
  return (
    <section id="banquet-packages" className="scroll-mt-24 bg-white py-20 lg:py-[140px]">
      <div className={container}>
        <SectionHeading pill eyebrow="Weddings & Celebration Venues" lines={["Make Every Celebration Special"]} />
        <div className="mt-10 grid gap-[30px] sm:grid-cols-2 lg:mt-[55px] lg:grid-cols-3">
          {packages.map((pkg) => (
            <PackageCard key={pkg.id} pkg={pkg} />
          ))}
        </div>
      </div>
    </section>
  );
}
