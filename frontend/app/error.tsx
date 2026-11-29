"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-[1440px] flex-col items-start justify-center gap-5 px-4 py-24 sm:px-6 lg:px-10">
      <p className="font-mono text-sm text-destructive">
        error: process exited with code 1{error.digest ? ` (${error.digest})` : ""}
      </p>
      <h1 className="font-mono text-4xl font-extrabold tracking-tighter sm:text-5xl">
        Something went wrong<span className="text-primary glow-text">_</span>
      </h1>
      <p className="max-w-[500px] text-lg text-muted-foreground">
        An error occurred while processing your request. Please try again.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          <RotateCcw size={16} /> try again
        </button>
        <Link href="/" className="btn-outline">
          go home
        </Link>
      </div>
    </div>
  );
}
