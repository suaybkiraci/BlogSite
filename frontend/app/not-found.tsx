import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-[1440px] flex-col items-start justify-center gap-5 px-4 py-24 sm:px-6 lg:px-10">
      <p className="font-mono text-sm text-muted-foreground">
        <span className="text-primary">$</span> cd ./this-page
      </p>
      <p className="font-mono text-sm text-destructive">bash: cd: no such file or directory</p>
      <h1 className="font-mono text-6xl font-extrabold tracking-tighter sm:text-8xl">
        404<span className="text-primary glow-text">_</span>
      </h1>
      <p className="max-w-[500px] text-lg text-muted-foreground">
        The page you’re looking for doesn’t exist. It might have been moved or deleted.
      </p>
      <Link href="/" className="btn-primary">
        <ArrowLeft size={16} /> back home
      </Link>
    </div>
  );
}
