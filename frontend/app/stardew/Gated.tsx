import PasswordGate from "./PasswordGate";
import { hasAccess, isPasswordConfigured } from "./access";

/** Shows the page only to visitors who already entered the password; everyone else gets the gate. */
export default async function Gated({ next, children }: { next: string; children: React.ReactNode }) {
  if (await hasAccess()) return children;
  return <PasswordGate configured={isPasswordConfigured()} next={next} />;
}
