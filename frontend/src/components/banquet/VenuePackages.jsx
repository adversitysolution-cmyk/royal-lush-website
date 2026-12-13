import { useState } from "react";
import { PiHeartFill, PiHeartLight } from "react-icons/pi";
import SectionHeading from "../SectionHeading";
import { container } from "./shared";
import { usePublicData, formatRupees } from "../../lib/usePublicData";

function PackageCard({ pkg }) {
  const [saved, setSaved] = useState(false);
  return (
    <article data-reveal className="card-hover group min-w-0 border border-brand-border bg-white">
      <div className="relative">
        <img
          src={pkg.img}
          alt={pkg.alt}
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
  const { data, loading, failed, retry } = usePublicData("/api/v1/banquet");
  const packages = (data?.packages ?? []).map((pkg) => ({
    id: pkg.slug,
    title: pkg.name,
    price: formatRupees(pkg.pricePerDay).replace("₹", ""),
    period: pkg.description || "Per day",
    img: pkg.image?.url,
    alt: pkg.image?.alt ?? "",
  }));
  return (
    <section id="banquet-packages" className="scroll-mt-24 bg-white py-20 lg:py-[140px]">
      <div className={container}>
        <SectionHeading pill eyebrow="Weddings & Celebration Venues" lines={["Make Every Celebration Special"]} />
        {loading && <p role="status" className="mt-10 text-center">Loading packages…</p>}
        {failed && (
          <div className="mt-10 text-center">
            <p role="alert">Packages are temporarily unavailable.</p>
            <button type="button" className="mt-2 underline" onClick={retry}>Try again</button>
          </div>
        )}
        {!loading && !failed && packages.length === 0 && <p className="mt-10 text-center">Packages will appear here soon.</p>}
        <div className="mt-10 grid gap-[30px] sm:grid-cols-2 lg:mt-[55px] lg:grid-cols-3">
          {packages.map((pkg) => (
            <PackageCard key={pkg.id} pkg={pkg} />
          ))}
        </div>
      </div>
    </section>
  );
}
