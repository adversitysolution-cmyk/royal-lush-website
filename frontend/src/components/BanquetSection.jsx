import { Link } from "react-router-dom";
import SectionHeading from "./SectionHeading";
import { usePublicData, formatRupees } from "../lib/usePublicData";
import Button from "./ui/Button";

export default function BanquetSection() {
  const { data, loading, failed, retry } = usePublicData("/api/v1/banquet");
  const packages = (data?.packages ?? []).map((pkg) => ({
    id: pkg.slug,
    title: pkg.name,
    price: formatRupees(pkg.pricePerDay),
    description: pkg.description,
    img: pkg.image?.url,
    alt: pkg.image?.alt ?? "",
  }));
  return (
    <section id="banquet" className="bg-white pb-24 pt-4 lg:pb-[140px]">
      <div className="mx-auto max-w-[1290px] px-4 sm:px-6 lg:px-0">
        <SectionHeading pill eyebrow="Banquet & Wedding Venues" lines={["Celebrate Your Special Moments"]} />

        {loading && <p role="status" className="mt-10 text-center">Loading venues…</p>}
        {failed && (
          <div className="mt-10 text-center">
            <p role="alert">Venue details are temporarily unavailable.</p>
            <button type="button" className="mt-2 underline" onClick={retry}>Try again</button>
          </div>
        )}
        {!loading && !failed && packages.length === 0 && <p className="mt-10 text-center">Venue packages will appear here soon.</p>}
        <div className="mt-14 grid gap-[30px] sm:grid-cols-2 lg:grid-cols-3 lg:px-[15px]">
          {packages.map((pkg) => (
            <Link
              key={pkg.id}
              data-reveal
              to="/banquet-wedding"
              className="card-hover group flex h-full flex-col overflow-hidden rounded-3xl border border-brand-border bg-white shadow-[0_10px_30px_rgba(4,28,0,0.06)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-heading"
            >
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
                  <span className="font-heading text-2xl leading-none">{pkg.price}</span>
                  <span className="ml-1 text-sm text-brand-text">/ day</span>
                </p>
              </div>

              <div className="flex flex-1 flex-col gap-3 p-6">
                <h3 className="font-heading text-2xl leading-tight text-brand-heading">{pkg.title}</h3>
                {pkg.description && <p className="line-clamp-2 text-base leading-7 text-brand-text">{pkg.description}</p>}
                <Button as="span" block className="mt-auto">View packages</Button>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
