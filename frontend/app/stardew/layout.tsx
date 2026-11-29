import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Stardew?",
  description: "Benimle Stardew Valley oynar mısın?",
  robots: { index: false, follow: false },
};

export default function StardewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
