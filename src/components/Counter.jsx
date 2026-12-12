import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";

export default function Counter({ target, suffix = "", duration = 1.6, decimals = 0 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const start = performance.now();
    const factor = 10 ** decimals;
    const tick = (now) => {
      const progress = Math.min((now - start) / (duration * 1000), 1);
      setValue(Math.floor(progress * target * factor) / factor);
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [inView, target, duration, decimals]);

  return (
    <span ref={ref}>
      {value}
      {suffix}
    </span>
  );
}
