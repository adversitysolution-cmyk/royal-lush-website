import { Link } from "react-router-dom";

/** Page title banner, as on theroyallush.com/about-us-02 (minus the 100px the live fixed header overlaps). */
export default function AboutBanner() {
  return (
    <section
      className="relative bg-brand-cream bg-bottom bg-no-repeat px-4 pb-12 pt-12 sm:px-[15px] lg:pb-[45px] lg:pt-[60px]"
      style={{
        backgroundImage: "url('/images/about-us-breadcrumb.jpg')",
        backgroundSize: "max(100%, 1803px) auto",
      }}
    >
      {/* White wash over the photo (the live gradient, cropped to the part below the header) */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.35)_0%,rgba(255,255,255,0.4)_7%,rgba(255,255,255,0.8)_36%,rgba(255,255,255,0.9)_73%,#fff_100%)]"
      />
      <div className="relative mx-auto flex max-w-[1290px] flex-col items-center text-center lg:min-h-[204px]">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-[11px] rounded-[28px] bg-white px-5 pb-[5px] pt-1.5 text-base font-medium uppercase leading-[30px] tracking-[0.96px]">
            <li>
              <Link to="/" className="text-brand-heading hover:underline">
                Home
              </Link>
            </li>
            <li aria-hidden className="h-0.5 w-3.5 bg-[#d9d9d9]" />
            <li aria-current="page" className="text-brand-dark">
              About Us
            </li>
          </ol>
        </nav>
        <h1 className="mt-[17px] font-heading text-[36px] leading-[1.2] text-brand-heading sm:text-5xl lg:text-[60px] lg:leading-[78px]">
          Where Luxury Meets Timeless Elegance
        </h1>
        <p className="mt-2 max-w-[850px] text-lg leading-[30px] text-brand-text">
          Experience the perfect blend of royal luxury and nature’s beauty at The Royal Lush.
        </p>
      </div>
    </section>
  );
}
