export default function RotatingBadge({ className = "" }) {
  return (
    <div className={`relative flex h-36 w-36 items-center justify-center ${className}`}>
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full animate-spin-slow">
        <defs>
          <path id="badge-circle-top" d="M 20,100 A 80,80 0 0 1 180,100" />
          <path id="badge-circle-bottom" d="M 180,100 A 80,80 0 0 1 20,100" />
        </defs>
        <text fill="#123b2a" fontSize="13" letterSpacing="2" fontFamily="Jost, sans-serif" fontWeight="600">
          <textPath href="#badge-circle-top" startOffset="50%" textAnchor="middle">
            THE ROYAL LUSH
          </textPath>
        </text>
        <text fill="#123b2a" fontSize="13" letterSpacing="2" fontFamily="Jost, sans-serif" fontWeight="600">
          <textPath href="#badge-circle-bottom" startOffset="50%" textAnchor="middle">
            &#8226; THE ROYAL LUSH &#8226;
          </textPath>
        </text>
      </svg>
      <img src="/images/cropped-rls.png" alt="" className="h-12 w-12 object-contain" />
    </div>
  );
}
