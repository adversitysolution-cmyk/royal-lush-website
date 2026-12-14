import { useCallback, useEffect, useState } from "react";

import StaffCalendar from "./StaffCalendar";
import PoolPanel from "./PoolPanel";
import EventsPanel from "./EventsPanel";
import FrontDesk from "./FrontDesk";
import OwnerDashboard from "./OwnerDashboard";
import EnquiriesPanel from "./EnquiriesPanel";
import CmsPanel from "./CmsPanel";
import { staffRequest } from "../api/staff";

function SignIn({ onSignIn }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setMessage("");
    try {
      const user = await staffRequest("/auth/login", {
        method: "POST",
        body: { email: values.get("email"), password: values.get("password"), otp: values.get("otp") },
      });
      form.reset();
      onSignIn(user);
    } catch (error) {
      form.elements.namedItem("password").value = "";
      form.elements.namedItem("otp").value = "";
      setMessage(error.status === 401
        ? "Check your email, password, and authenticator code."
        : error.status === 429
          ? "Too many sign-in attempts. Try again shortly."
          : "Sign-in is temporarily unavailable.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-5 p-6 sm:p-8">
      <h1 className="font-heading text-3xl text-forest-900">Staff sign-in</h1>
      <label className="block">
        <span className="block text-sm font-medium">Staff email</span>
        <input className="mt-1 w-full rounded-lg border border-line p-3" name="email" type="email" autoComplete="username" required maxLength={254} />
      </label>
      <label className="block">
        <span className="block text-sm font-medium">Password</span>
        <input className="mt-1 w-full rounded-lg border border-line p-3" name="password" type="password" autoComplete="current-password" required maxLength={256} />
      </label>
      <label className="block">
        <span className="block text-sm font-medium">Authenticator code</span>
        <input className="mt-1 w-full rounded-lg border border-line p-3" name="otp" type="text" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} />
      </label>
      {message && <p role="alert" className="text-sm">{message}</p>}
      <button disabled={busy} className="rounded-lg bg-forest-800 px-5 py-3 font-medium text-white disabled:opacity-50">
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

function RoomInventory({ onSessionExpired }) {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    setResult(null);
    try {
      const { data } = await staffRequest("/admin/room-units");
      setResult({ data });
    } catch (error) {
      if (error.status === 401) onSessionExpired();
      else setResult({ message: error.status === 403
        ? "Your staff role cannot view room inventory."
        : "Room inventory is temporarily unavailable." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 border-t border-line pt-5">
      <button type="button" onClick={load} disabled={busy} className="font-medium text-forest-800 underline disabled:opacity-50">
        {busy ? "Loading inventory…" : "View room inventory"}
      </button>
      {result?.message && <p role="alert" className="mt-3">{result.message}</p>}
      {result?.data?.length === 0 && <p className="mt-3">No room units have been added.</p>}
      {result?.data?.length > 0 && (
        <ul className="mt-3 divide-y divide-line">
          {result.data.map((unit) => (
            <li key={unit.code} className="flex justify-between gap-3 py-2 text-sm">
              <span>{unit.code} · {unit.roomTypeName}</span>
              <span className="text-muted">{unit.status}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function StaffDashboard({ onSessionExpired, role, user }) {
  const [dashboard, setDashboard] = useState({ loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    staffRequest("/admin/dashboard", { signal: controller.signal })
      .then(({ roomInventory }) => {
        if (!controller.signal.aborted) setDashboard({ roomInventory });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.status === 401) onSessionExpired();
        else setDashboard({ failed: true });
      });
    return () => controller.abort();
  }, [attempt, onSessionExpired]);

  if (dashboard.loading) return <p className="mt-5" role="status">Loading staff dashboard…</p>;
  if (dashboard.failed) {
    return (
      <div className="mt-5">
        <p role="alert">The dashboard is temporarily unavailable.</p>
        <button type="button" className="mt-2 underline" onClick={() => {
          setDashboard({ loading: true });
          setAttempt((current) => current + 1);
        }}>Try again</button>
      </div>
    );
  }

  const inventory = dashboard.roomInventory;
  if (!inventory) return <p className="mt-5 text-muted">Room inventory is unavailable for your staff role.</p>;

  return (
    <>
      <dl className="mt-6 grid grid-cols-3 gap-3 rounded-xl bg-forest-50 p-4">
        {[
          ["Room units", inventory.total],
          ["Active", inventory.active],
          ["Maintenance", inventory.maintenance],
        ].map(([label, count]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-xl font-medium text-forest-900">{count}</dd>
          </div>
        ))}
      </dl>
      {(role === "owner" || role === "manager") && <OwnerDashboard user={user} onSessionExpired={onSessionExpired} />}
      {(role === "owner" || role === "manager" || role === "reception") && <FrontDesk onSessionExpired={onSessionExpired} />}
      {(role === "owner" || role === "manager" || role === "content_editor") && <CmsPanel role={role} onSessionExpired={onSessionExpired} />}
      {(role === "owner" || role === "manager" || role === "reception") && <EnquiriesPanel onSessionExpired={onSessionExpired} />}
      <RoomInventory onSessionExpired={onSessionExpired} />
      <StaffCalendar onSessionExpired={onSessionExpired} canConfirm={role === "manager" || role === "reception"} />
      <PoolPanel role={role} onSessionExpired={onSessionExpired} />
      <EventsPanel role={role} onSessionExpired={onSessionExpired} />
    </>
  );
}

export default function StaffApp() {
  const [session, setSession] = useState({ loading: true, user: null });
  const sessionExpired = useCallback(() => setSession({ loading: false, user: null }), []);
  const [message, setMessage] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    staffRequest("/auth/me", { signal: controller.signal })
      .then((user) => {
        if (!controller.signal.aborted) setSession({ loading: false, user });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setSession({ loading: false, user: null, unavailable: error.status !== 401 });
        }
      });
    return () => controller.abort();
  }, [attempt]);

  async function signOut() {
    setSigningOut(true);
    setMessage("");
    try {
      await staffRequest("/auth/logout", { method: "POST" });
      setSession({ loading: false, user: null });
    } catch {
      setMessage("Could not sign out. Try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <main className={`mx-auto px-4 py-16 ${session.user ? "max-w-6xl" : "max-w-lg"}`}>
      {session.loading && <p role="status">Checking your session…</p>}
      {session.unavailable && (
        <div className="card p-6">
          <p role="alert">Staff access is temporarily unavailable.</p>
          <button type="button" className="mt-3 underline" onClick={() => {
            setSession({ loading: true, user: null });
            setAttempt((current) => current + 1);
          }}>Try again</button>
        </div>
      )}
      {!session.loading && !session.unavailable && !session.user && (
        <SignIn onSignIn={(user) => setSession({ loading: false, user })} />
      )}
      {session.user && (
        <div className="card p-6 sm:p-8">
          <h1 className="font-heading text-3xl text-forest-900">{session.user.name}</h1>
          <p className="mt-1 text-sm capitalize text-muted">{session.user.role.replaceAll("_", " ")}</p>
          <StaffDashboard onSessionExpired={sessionExpired} role={session.user.role} user={session.user} />
          <button type="button" disabled={signingOut} onClick={signOut} className="mt-6 rounded-lg border border-line px-4 py-2">
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
          {message && <p role="alert" className="mt-3">{message}</p>}
        </div>
      )}
    </main>
  );
}
