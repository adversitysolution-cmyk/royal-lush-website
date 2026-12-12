// Layout + colour helpers shared by the Banquet & Wedding page sections.

/** 1290px content column at 1440 (75px gutters), fluid below. */
export const container = "mx-auto w-full max-w-[1338px] px-4 sm:px-6";

/**
 * Live buttons are bright green (#5eb253) with white text (2.6:1). We keep the
 * green and switch the label to the dark brand colour (7:1) for contrast.
 */
export const greenButton =
  "btn-cta inline-flex items-center justify-center gap-3 bg-[#5eb253] px-[30px] text-base font-medium uppercase text-brand-dark hover:text-white focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-4";
