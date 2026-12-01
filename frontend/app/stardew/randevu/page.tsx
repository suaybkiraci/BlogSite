import type { Metadata } from "next";
import Gated from "../Gated";
import StardewGame from "../StardewGame";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Stardew? · Randevu" };

export default function RandevuPage() {
  return (
    <Gated next="/stardew/randevu">
      <StardewGame />
    </Gated>
  );
}
