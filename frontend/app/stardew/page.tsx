import PasswordGate from "./PasswordGate";
import StardewGame from "./StardewGame";
import { hasAccess, isPasswordConfigured } from "./access";

// Depends on the visitor's cookie, so it can never be prerendered.
export const dynamic = "force-dynamic";

export default async function StardewPage() {
  if (await hasAccess()) return <StardewGame />;
  return <PasswordGate configured={isPasswordConfigured()} />;
}
