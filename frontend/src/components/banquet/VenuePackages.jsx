import SectionHeading from "../SectionHeading";
import { container } from "./shared";
import { usePublicData, formatRupees } from "../../lib/usePublicData";
import Button from "../ui/Button";

function PackageCard({ pkg }) {
  return (
    <article data-reveal className="card-hover group flex h-full min-w-0 flex-col overflow-hidden rounded-3xl border border-brand-border bg-white shadow-[0_10px_30px_rgba(4,28,0,0.06)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-cream">
        {pkg.img && (
          <img
            src={pkg.img}
            alt={pkg.alt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        )}
        <p className="absolute bottom-4 left-4 rounded-xl bg-white px-3.5 py-2 text-brand-dark shadow-sm">
          <span className="block text-xs uppercase tracking-[0.08em] text-brand-text">From</span>
          <span className="font-heading text-2xl leading-none">₹{pkg.price}</span>
          <span className="ml-1 text-sm text-brand-text">/ day</span>
        </p>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-6">
        <h3 className="font-heading text-2xl leading-tight text-brand-heading">{pkg.title}</h3>
        {pkg.period && <p className="text-base leading-7 text-brand-text">{pkg.period}</p>}
        <Button as="a" href="#banquet-availability" block className="mt-auto">Book venue</Button>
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
    period: pkg.description,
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
