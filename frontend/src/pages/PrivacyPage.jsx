import LegalPage from "../components/legal/LegalPage";
import { PRIVACY_UPDATED, privacySections } from "../data/legal";

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" updated={PRIVACY_UPDATED} sections={privacySections} />;
}
