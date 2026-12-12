// Small shared bits for the booking screens.

/** "Suite 101", "Deluxe 203", "Dormitory 401" */
export const roomName = (typeName, code) => `${typeName === "Deluxe Room" ? "Deluxe" : typeName} ${code}`;

/** A react-router <Link> styled like the primary <Button>. */
export const linkButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-forest-800 px-4 text-[15px] font-medium text-white transition-colors hover:bg-forest-900";

export const linkButtonSecondary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-[15px] font-medium text-ink transition-colors hover:border-forest-700/40 hover:bg-forest-50";
