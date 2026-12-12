/**
 * Circular "THE ROYAL LUSH" badge: the lettering ring turns slowly around the
 * static logo, matching the badge on theroyallush.com.
 */
export default function RotatingBadge({ className = "" }) {
  const label = "THE ROYAL LUSH - THE ROYAL LUSH - THE ROYAL LUSH - ";
  return (
    <div className={className} aria-hidden>
      <div className="relative flex h-full w-full items-center justify-center rounded-full bg-white">
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full animate-[spin_20s_linear_infinite]">
        <defs>
          <path id="royal-lush-badge-ring" d="M 100,100 m -78,0 a 78,78 0 1,1 156,0 a 78,78 0 1,1 -156,0" />
        </defs>
        <text fill="#111" fontSize="17" fontFamily="Jost, sans-serif" fontWeight="600" letterSpacing="1.5">
          <textPath href="#royal-lush-badge-ring" textLength="486" lengthAdjust="spacing">
            {label}
          </textPath>
        </text>
      </svg>
        <img src="/images/cropped-rls.png" alt="" className="relative h-[46%] w-[46%] object-contain" />
      </div>
    </div>
  );
}
