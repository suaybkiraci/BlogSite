import Link from "next/link";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-7 font-mono text-[13px] text-muted-foreground sm:px-6 lg:px-10">
        <span>© {year} suayb.com</span>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5">
          <Link href="/" className="py-2.5 transition hover:text-foreground">home</Link>
          <Link href="/blog" className="py-2.5 transition hover:text-foreground">blog</Link>
          <Link href="/contact" className="py-2.5 transition hover:text-foreground">contact</Link>
        </nav>
      </div>
    </footer>
  );
}
