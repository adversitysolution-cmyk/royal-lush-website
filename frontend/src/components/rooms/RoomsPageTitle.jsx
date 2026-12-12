import { Fragment } from "react";
import { Link } from "react-router-dom";

/**
 * Page title band used on theroyallush.com inner pages (safar-page-title-area):
 * 349px tall, cover photo under a rgba(20,9,0,.75) shade, Marcellus 60px title and a pill breadcrumb.
 * crumbs: [{ label, to? }] — the last item is the current page.
 */
export default function RoomsPageTitle({ title, crumbs, bg = "/images/Elegant-Teal-Hotel-Suite-Retreat-2.png" }) {
  return (
    <section
      className="relative bg-brand-heading bg-cover bg-center px-4 py-20 text-center sm:px-6 lg:pb-[107px] lg:pt-[105px]"
      style={{ backgroundImage: `url('${bg}')` }}
    >
      <div className="absolute inset-0 bg-[rgba(20,9,0,0.75)]" aria-hidden />
      <div className="relative mx-auto max-w-[1290px]">
        <h1 className="font-heading text-[40px] leading-[1.2] text-white sm:text-5xl lg:text-[60px] lg:leading-[72px]">
          {title}
        </h1>
        <nav aria-label="Breadcrumb" className="mt-[25px]">
          <ol className="inline-flex flex-wrap items-center justify-center gap-y-1 rounded-[20px] bg-white/10 px-5 py-[9px] text-sm font-medium uppercase leading-[22px] sm:text-base">
            {crumbs.map((c, i) => (
              <Fragment key={c.label}>
                {i > 0 && <li aria-hidden className="mx-[11px] h-0.5 w-3.5 bg-white" />}
                <li>
                  {c.to ? (
                    <Link to={c.to} className="text-white transition-colors hover:text-brand-gold">
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-white/75">
                      {c.label}
                    </span>
                  )}
                </li>
              </Fragment>
            ))}
          </ol>
        </nav>
      </div>
    </section>
  );
}
