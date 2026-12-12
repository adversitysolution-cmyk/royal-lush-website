import { HiOutlineLockClosed } from "react-icons/hi2";
import { useRole } from "../auth/roles";
import { EmptyState } from "./ui";

/** Shows a friendly "no access" state when the current role lacks a permission. */
export default function RequirePermission({ perm, children }) {
  const { can, user } = useRole();
  if (can(perm)) return children;
  return (
    <div className="card mx-auto mt-10 max-w-lg">
      <EmptyState icon={HiOutlineLockClosed} title="You don't have access to this page">
        The {user.label} role can't open this screen. Switch role from the user menu to preview it.
      </EmptyState>
    </div>
  );
}
