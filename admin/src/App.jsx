import { Route, Routes } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import RequirePermission from "./components/RequirePermission";
import { RoleProvider } from "./auth/roles";
import { ToastProvider } from "./components/ui";
import Dashboard from "./pages/Dashboard";
import BookingCalendar from "./pages/BookingCalendar";
import Reservations from "./pages/Reservations";
import BookingDetailPage from "./pages/BookingDetailPage";
import NewBooking from "./pages/NewBooking";
import FrontDesk from "./pages/FrontDesk";
import RoomOperations from "./pages/RoomOperations";
import RatesInventory from "./pages/RatesInventory";
import Pool from "./pages/Pool";
import Events from "./pages/Events";
import Payments from "./pages/Payments";
import Guests from "./pages/Guests";
import NotFound from "./pages/NotFound";

const guard = (perm, el) => <RequirePermission perm={perm}>{el}</RequirePermission>;

export default function App() {
  return (
    <RoleProvider>
      <ToastProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={guard("dashboard.view", <Dashboard />)} />
            <Route path="bookings" element={guard("bookings.view", <Reservations />)} />
            <Route path="bookings/calendar" element={guard("bookings.view", <BookingCalendar />)} />
            <Route path="bookings/new" element={guard("bookings.manage", <NewBooking />)} />
            <Route path="bookings/:reference" element={guard("bookings.view", <BookingDetailPage />)} />
            <Route path="front-desk" element={guard("frontdesk.use", <FrontDesk />)} />
            <Route path="rooms" element={guard("rooms.view", <RoomOperations />)} />
            <Route path="rates" element={guard("rates.view", <RatesInventory />)} />
            <Route path="pool" element={guard("pool.view", <Pool />)} />
            <Route path="events" element={guard("events.view", <Events />)} />
            <Route path="payments" element={guard("payments.view", <Payments />)} />
            <Route path="guests" element={guard("guests.view", <Guests />)} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </ToastProvider>
    </RoleProvider>
  );
}
