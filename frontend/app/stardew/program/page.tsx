import type { Metadata } from "next";
import Gated from "../Gated";
import Planner from "../Planner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Stardew? · Program" };

export default function ProgramPage() {
  return (
    <Gated next="/stardew/program">
      <Planner />
    </Gated>
  );
}
