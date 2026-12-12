import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import BanquetPage from "./pages/BanquetPage";
import PoolPage from "./pages/PoolPage";
import RoomsListPage from "./pages/RoomsListPage";
import RoomDetail from "./pages/RoomDetail";

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/banquet-wedding" element={<BanquetPage />} />
        <Route path="/swimming-pool" element={<PoolPage />} />
        <Route path="/accommodations/rooms-suites" element={<RoomsListPage />} />
        <Route path="/accommodation/:slug" element={<RoomDetail />} />
      </Route>
    </Routes>
  );
}

export default App;
