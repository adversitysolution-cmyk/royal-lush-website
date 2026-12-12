import { createContext, useContext, useMemo, useState } from "react";

// Mirrors the permission matrix in docs/DASHBOARDS.md §2. The backend is the
// real gatekeeper; this only shapes what each role sees.
export const ROLES = {
  owner: { label: "Owner", name: "Anil Rathore", initials: "AR" },
  manager: { label: "Resort Manager", name: "Ritu Lal", initials: "RL" },
  reception: { label: "Reception", name: "Sanjay Kumar", initials: "SK" },
  accounts: { label: "Accounts", name: "Deepa Agarwal", initials: "DA" },
};

const P = {
  "dashboard.view": ["owner", "manager", "reception", "accounts"],
  "bookings.view": ["owner", "manager", "reception", "accounts"],
  "bookings.manage": ["manager", "reception"],
  "rooms.view": ["owner", "manager", "reception"],
  "rooms.manage": ["manager", "reception"],
  "rates.view": ["owner", "manager", "reception", "accounts"],
  "rates.manage": ["manager"],
  "rates.approve": ["owner"],
  "pool.view": ["owner", "manager", "reception", "accounts"],
  "pool.manage": ["manager", "reception"],
  "events.view": ["owner", "manager", "reception", "accounts"],
  "events.manage": ["manager"],
  "events.enquiries": ["manager", "reception"],
  "guests.view": ["owner", "manager", "reception", "accounts"],
  "guests.manage": ["manager", "reception"],
  "payments.view": ["owner", "manager", "reception", "accounts"],
  "payments.collect": ["reception", "accounts", "owner"],
  "payments.verify": ["accounts", "owner"],
  "payments.refund": ["accounts", "owner"],
  "frontdesk.use": ["reception", "manager"],
};

const RoleContext = createContext(null);

export function RoleProvider({ children }) {
  const [role, setRole] = useState(() => {
    try {
      return localStorage.getItem("rl-admin-role") || "manager";
    } catch {
      return "manager";
    }
  });
  const value = useMemo(
    () => ({
      role,
      user: ROLES[role],
      setRole: (r) => {
        setRole(r);
        try {
          localStorage.setItem("rl-admin-role", r);
        } catch {
          /* private mode */
        }
      },
      can: (perm) => (P[perm] ?? []).includes(role),
    }),
    [role]
  );
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  return useContext(RoleContext);
}
