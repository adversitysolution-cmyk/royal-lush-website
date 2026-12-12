import { createContext, useCallback, useContext, useState } from "react";
import { HiCheckCircle, HiExclamationTriangle } from "react-icons/hi2";

const ToastContext = createContext(() => {});

/** toast("Booking moved") or toast("Couldn't save", "error") */
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((message, tone = "success") => {
    const id = Math.random().toString(36).slice(2);
    setItems((x) => [...x, { id, message, tone }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3800);
  }, []);
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
        {items.map((t) => (
          <div key={t.id} className="pointer-events-auto flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-3 text-sm text-white shadow-lg">
            {t.tone === "error" ? <HiExclamationTriangle className="text-gold-light" aria-hidden /> : <HiCheckCircle className="text-[#8fd39d]" aria-hidden />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
