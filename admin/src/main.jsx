import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";

const App = import.meta.env.VITE_ADMIN_DEMO === "true"
  ? lazy(() => import("./App"))
  : lazy(() => import("./auth/StaffApp"));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Suspense fallback={<p role="status" className="p-6">Loading staff portal…</p>}>
        <App />
      </Suspense>
    </BrowserRouter>
  </StrictMode>
);
