import Gated from "./Gated";
import StardewHome from "./StardewHome";

// Depends on the visitor's cookie, so it can never be prerendered.
export const dynamic = "force-dynamic";

export default function StardewPage() {
  return (
    <Gated next="/stardew">
      <StardewHome />
    </Gated>
  );
}
