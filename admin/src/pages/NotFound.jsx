import { Link } from "react-router-dom";
import { HiOutlineMap } from "react-icons/hi2";
import { EmptyState } from "../components/ui";

export default function NotFound() {
  return (
    <div className="card mx-auto mt-10 max-w-lg">
      <EmptyState icon={HiOutlineMap} title="Page not found" action={<Link to="/" className="mt-2 text-sm font-medium text-forest-700 hover:underline">Back to the dashboard</Link>}>
        This page doesn't exist in the operations portal.
      </EmptyState>
    </div>
  );
}
