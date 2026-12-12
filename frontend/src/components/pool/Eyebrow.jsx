/** Small uppercase label with the eight-point star the live site uses before section titles. */
export function StarBurst({ className = "" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M12 0l2.1 6.9L20.5 3.5l-3.4 6.4L24 12l-6.9 2.1 3.4 6.4-6.4-3.4L12 24l-2.1-6.9-6.4 3.4 3.4-6.4L0 12l6.9-2.1L3.5 3.5l6.4 3.4z" />
    </svg>
  );
}

export default function Eyebrow({ children, light = false, className = "" }) {
  return (
    <p
      className={`flex items-center gap-2 text-base font-medium uppercase leading-[26.56px] tracking-[0.96px] ${
        light ? "text-white" : "text-brand-text"
      } ${className}`}
    >
      <StarBurst className={`h-3 w-3 shrink-0 ${light ? "text-white/60" : "text-brand-dark"}`} />
      {children}
    </p>
  );
}
