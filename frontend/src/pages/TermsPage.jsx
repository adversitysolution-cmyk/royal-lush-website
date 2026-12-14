import LegalPage from "../components/legal/LegalPage";
import { termsSections, termsUpdated } from "../data/legal";

export default function TermsPage() {
  return <LegalPage title="Terms & Conditions" updated={termsUpdated} sections={termsSections} />;
}
