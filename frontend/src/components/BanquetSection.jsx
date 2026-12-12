import { Link } from "react-router-dom";
import SectionHeading from "./SectionHeading";

const packages = [1, 2, 3].map((n) => ({
  id: n,
  title: "Wedding Venue Package (1-3 Days)",
  price: "350,000",
  img: "/images/pexels-thevisionaryvows-32994497-scaled.jpg",
}));

export default function BanquetSection() {
  return (
    <section id="banquet" className="bg-white pb-24 pt-4 lg:pb-[140px]">
      <div className="mx-auto max-w-[1290px] px-4 sm:px-6 lg:px-0">
        <SectionHeading pill eyebrow="Banquet & Wedding Venues" lines={["Celebrate Your Special Moments"]} />

        <div className="mt-14 grid gap-[30px] sm:grid-cols-2 lg:grid-cols-3 lg:px-[15px]">
          {packages.map((pkg) => (
            <Link
              key={pkg.id}
              data-reveal
              to="/banquet-wedding"
              className="group relative block h-[420px] overflow-hidden bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-heading lg:h-[470px]"
            >
              <img
                src={pkg.img}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
              <p className="absolute left-[30px] top-[30px] -translate-y-2 bg-white px-3 py-1.5 font-heading text-base text-brand-text opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                From <span className="text-xl text-brand-heading">₹{pkg.price}</span>
              </p>
              <div className="absolute inset-x-[30px] bottom-[30px]">
                <h3 className="font-heading text-[28px] leading-[42px] text-white">
                  <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]">
                    {pkg.title}
                  </span>
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
