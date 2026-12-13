import { useState } from "react";
import { Link } from "react-router-dom";
import { HiOutlineHeart, HiHeart } from "react-icons/hi";
import { HiOutlineUser, HiArrowUpRight } from "react-icons/hi2";
import { PiBed } from "react-icons/pi";
import { SwapIcon } from "../ui/ButtonParts";

/**
 * "Browse Similar Escape" card (safar-room__item). Same anatomy as the home RoomCard but it also
 * supports the pool products, which link elsewhere and use a different price line.
 */
export default function EscapeCard({ item }) {
  const [liked, setLiked] = useState(false);
  const href = item.href || `/accommodation/${item.slug}`;
  return (
    <article className="group flex h-full flex-col rounded-3xl border border-brand-border bg-white p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-base text-brand-text">
            {item.type && (
              <span className="flex items-center gap-2">
                <PiBed className="text-lg text-brand-heading" aria-hidden /> {item.type}
              </span>
            )}
            {item.guests && <span className="flex items-center gap-2">
              <HiOutlineUser className="text-lg text-brand-heading" aria-hidden /> {item.guests}
            </span>}
          </div>
          <p className="mt-3 font-heading text-lg leading-[1.3] text-brand-text">
            {item.priceText ? (
              <span className="text-brand-text">{item.priceText}</span>
            ) : (
              <>
                From <span className="text-2xl text-brand-heading">{item.priceLabel ?? `₹${item.price}`}</span>/{item.period || "Per Night"}
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLiked((v) => !v)}
          aria-label={liked ? `Remove ${item.name} from wishlist` : `Add ${item.name} to wishlist`}
          aria-pressed={liked}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[10px] bg-[rgba(201,122,79,0.1)] text-[23px] text-brand-dark transition-colors hover:bg-[rgba(201,122,79,0.2)]"
        >
          {liked ? <HiHeart className="text-brand-copper" /> : <HiOutlineHeart />}
        </button>
      </div>

      <Link to={href} className="mt-6 block overflow-hidden rounded-xl" tabIndex={-1} aria-hidden>
        <img
          src={item.cover}
          alt=""
          loading="lazy"
          className="h-[230px] w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </Link>

      <div className="mt-5 flex flex-1 flex-col rounded-xl bg-gradient-to-b from-brand-cream to-[#f9f4ef]/40 p-6">
        <h3 className="font-heading text-2xl leading-[1.2] text-brand-heading">
          <Link
            to={href}
            className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 hover:bg-[length:100%_1px]"
          >
            {item.name}
          </Link>
        </h3>
        <p className="mt-2.5 line-clamp-4 text-base leading-[26.5px] text-brand-text">
          {item.tagline} {item.desc}
        </p>
        <Link
          to={href}
          className="link-arrow mt-4 inline-flex w-fit items-center gap-1.5 text-base font-medium uppercase text-brand-heading hover:text-brand-copper-text"
        >
          Explore now <SwapIcon icon={HiArrowUpRight} diagonal className="text-sm" />
          <span className="sr-only">: {item.name}</span>
        </Link>
      </div>
    </article>
  );
}
