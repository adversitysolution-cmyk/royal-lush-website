import { PiArrowUpRight } from "react-icons/pi";
import { RollText, SwapIcon } from "./ButtonParts";

/**
 * The one button used across the website.
 * Label on the left, arrow on the right. On hover the whole button takes the full colour.
 * variant: "primary" (filled forest green) or "secondary" (outlined).
 * arrow: shows the round arrow. block: full width. Pass `as={Link}` and `to` to make it a link.
 */
export default function Button({ as: Tag = "button", variant = "primary", arrow = true, block = false, className = "", children, ...rest }) {
  const shape = [
    "group inline-flex h-14 items-center justify-between gap-4 rounded-full border text-base font-medium uppercase tracking-[0.04em] whitespace-nowrap",
    "transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-heading",
    "disabled:cursor-not-allowed disabled:opacity-60",
    arrow ? "pl-7 pr-2" : "px-7",
    block ? "w-full" : "",
    variant === "primary"
      ? "border-brand-dark bg-brand-dark text-white hover:border-brand-heading hover:bg-brand-heading"
      : "border-brand-dark bg-white text-brand-dark hover:bg-brand-dark hover:text-white",
  ].join(" ");
  const iconCircle = variant === "primary" ? "bg-white text-brand-dark" : "bg-brand-dark text-white group-hover:bg-white group-hover:text-brand-dark";
  return (
    <Tag className={`${shape} ${className}`.trim()} {...rest}>
      <span className="text-left"><RollText>{children}</RollText></span>
      {arrow && (
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${iconCircle}`}>
          <SwapIcon icon={PiArrowUpRight} diagonal />
        </span>
      )}
    </Tag>
  );
}
