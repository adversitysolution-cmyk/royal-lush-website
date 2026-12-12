/**
 * Building blocks for the theme's button animations (see .roll-text / .swap-icon in index.css).
 * They animate when any ancestor .btn-cta, .btn-expand, .link-arrow or .group is hovered or focused.
 */

/** Label that rolls up on hover while an identical copy rolls in from below. */
export function RollText({ children }) {
  return (
    <span className="roll-text">
      <span>{children}</span>
      <span aria-hidden>{children}</span>
    </span>
  );
}

/** Icon that flies out (right, or up-right when `diagonal`) as a copy flies in. */
export function SwapIcon({ icon: Icon, diagonal = false, className = "" }) {
  return (
    <span className={`swap-icon ${className}`} data-arrow={diagonal ? "diagonal" : undefined} aria-hidden>
      <Icon />
      <Icon />
    </span>
  );
}
