import { lazy } from "react";
import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import { liveRoomSearch } from "./lib/roomBooking";

const RoomAvailability = lazy(() => import("./pages/RoomAvailability"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const BanquetPage = lazy(() => import("./pages/BanquetPage"));
const PoolPage = lazy(() => import("./pages/PoolPage"));
const RoomsListPage = lazy(() => import("./pages/RoomsListPage"));
const AccommodationsPage = lazy(() => import("./pages/AccommodationsPage"));
const FaqPage = lazy(() => import("./pages/FaqPage"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));
const TermsPage = lazy(() => import("./pages/TermsPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const RoomDetail = lazy(() => import("./pages/RoomDetail"));

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        {liveRoomSearch && <Route path="/availability" element={<RoomAvailability />} />}
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/banquet-wedding" element={<BanquetPage />} />
        <Route path="/swimming-pool" element={<PoolPage />} />
        <Route path="/accommodations" element={<AccommodationsPage />} />
        <Route path="/accommodations/rooms-suites" element={<RoomsListPage />} />
        <Route path="/accommodation/:slug" element={<RoomDetail />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/privacy-policy" element={<PrivacyPage />} />
        <Route path="/terms-conditions" element={<TermsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
