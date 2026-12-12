import { lazy } from "react";
import { Route, Routes } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import RequirePermission from "./components/RequirePermission";
import { RoleProvider } from "./auth/roles";
import { ToastProvider } from "./components/ui";
import Dashboard from "./pages/Dashboard";

const BookingCalendar = lazy(() => import("./pages/BookingCalendar"));
const Reservations = lazy(() => import("./pages/Reservations"));
const BookingDetailPage = lazy(() => import("./pages/BookingDetailPage"));
const NewBooking = lazy(() => import("./pages/NewBooking"));
const FrontDesk = lazy(() => import("./pages/FrontDesk"));
const RoomOperations = lazy(() => import("./pages/RoomOperations"));
const RatesInventory = lazy(() => import("./pages/RatesInventory"));
const Pool = lazy(() => import("./pages/Pool"));
const Events = lazy(() => import("./pages/Events"));
const Payments = lazy(() => import("./pages/Payments"));
const Guests = lazy(() => import("./pages/Guests"));
const NotFound = lazy(() => import("./pages/NotFound"));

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
