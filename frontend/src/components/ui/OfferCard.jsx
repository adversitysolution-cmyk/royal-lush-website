import { Link } from "react-router-dom";
import { PiCheckCircle } from "react-icons/pi";
import Button from "./Button";

/**
 * The one offer card used across the site (rooms, banquet packages, pool passes).
 * Photo first with the label on it, then the name, a short description, facts and one action.
 */
export default function OfferCard({ to, image, label, title, description, chips = [], price, unit, cta = "View details" }) {
  return (
    <article
      data-reveal
      className="card-hover group flex h-full flex-col overflow-hidden rounded-3xl border border-brand-border bg-white shadow-[0_10px_30px_rgba(4,28,0,0.06)]"
    >
      <Link to={to} tabIndex={-1} aria-hidden className="relative block aspect-[4/3] overflow-hidden bg-brand-cream">
        {image?.url && (
          <img
            src={image.url}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        )}
        {label && (
          <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-sm font-medium text-brand-heading">{label}</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="space-y-2">
          <h3 className="font-heading text-[26px] leading-tight text-brand-heading">
            <Link
              to={to}
              className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 hover:bg-[length:100%_1px]"
            >
              {title}
            </Link>
          </h3>
          {description && <p className="line-clamp-2 text-base leading-7 text-brand-text">{description}</p>}
        </div>

        {chips.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <li key={c} className="rounded-full bg-brand-cream px-3 py-1 text-sm text-brand-text">{c}</li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-brand-border pt-5">
          {price && (
            <div>
              <p className="text-sm uppercase tracking-[0.08em] text-brand-text">From</p>
              <p className="font-heading text-3xl text-brand-heading">{price}</p>
              {unit && <p className="text-sm text-brand-text">{unit}</p>}
            </div>
          )}
          <Button as={Link} to={to}>{cta}</Button>
        </div>
      </div>
    </article>
  );
}

/**
 * Horizontal listing row: photo on one side, the details on the other.
 * `reverse` puts the photo on the right, so rows alternate down the page.
 * facts: [{ icon, label, value }] shown as a tidy two-column grid.
 */
export function OfferRow({ to, image, label, title, description, facts = [], highlights = [], price, unit, cta = "View details", reverse = false }) {
  return (
    <article
      data-reveal
      className="group grid items-center gap-8 md:grid-cols-2 md:gap-12 lg:gap-16"
    >
      <Link
        to={to}
        tabIndex={-1}
        aria-hidden
        className={`relative block aspect-[4/3] overflow-hidden rounded-3xl bg-brand-cream shadow-[0_18px_40px_rgba(4,28,0,0.10)] ${reverse ? "md:order-2" : ""}`}
      >
        {image?.url && (
          <img
            src={image.url}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        )}
      </Link>

      <div className={reverse ? "md:order-1" : ""}>
        {label && (
          <p className="inline-flex rounded-full bg-brand-cream px-3.5 py-1 text-sm font-medium text-brand-heading">{label}</p>
        )}
        <h3 className="mt-4 font-heading text-[32px] leading-[1.15] text-brand-heading sm:text-[38px]">
          <Link
            to={to}
            className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 hover:bg-[length:100%_1px]"
          >
            {title}
          </Link>
        </h3>
        {description && <p className="mt-4 line-clamp-3 text-lg leading-8 text-brand-text">{description}</p>}

        {facts.length > 0 && (
          <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-4 border-y border-brand-border py-6 sm:grid-cols-2">
            {facts.map((f) => (
              <div key={f.label} className="flex items-start gap-3">
                <f.icon aria-hidden className="mt-0.5 shrink-0 text-2xl text-brand-heading" />
                <div>
                  <dt className="text-sm uppercase tracking-[0.06em] text-brand-text/70">{f.label}</dt>
                  <dd className="mt-0.5 text-base font-medium text-brand-text">{f.value}</dd>
                </div>
              </div>
            ))}
          </dl>
        )}

        {highlights.length > 0 && (
          <ul className="mt-5 grid gap-2.5">
            {highlights.map((h) => (
              <li key={h} className="flex items-center gap-2.5 text-base text-brand-text">
                <PiCheckCircle aria-hidden className="shrink-0 text-xl text-brand-copper-text" />
                {h}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          {price && (
            <div>
              <p className="text-sm uppercase tracking-[0.08em] text-brand-text">From</p>
              <p className="font-heading text-[34px] leading-none text-brand-heading">{price}</p>
              {unit && <p className="mt-1 text-sm text-brand-text">{unit}</p>}
            </div>
          )}
          <Button as={Link} to={to}>{cta}</Button>
        </div>
      </div>
    </article>
  );
}
