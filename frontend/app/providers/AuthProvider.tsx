"use client";
import { useEffect } from "react";
import { useAuthStore } from "@/store/authStore";

/**
 * Restores the session from localStorage after hydration.
 * Children render immediately (also on the server) so pages are not blank until the
 * session check finishes; components that depend on the user read `initialized` themselves.
 */
export default function AuthInitializer({ children }: { children: React.ReactNode }) {
  const initialize = useAuthStore((s) => s.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return <>{children}</>;
}
