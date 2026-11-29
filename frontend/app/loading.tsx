export default function Loading() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-24 sm:px-6 lg:px-10" role="status">
      <p className="font-mono text-sm text-muted-foreground">
        <span className="text-primary">$</span> loading
        <span aria-hidden className="ml-1 inline-block h-4 w-2 animate-pulse bg-primary align-[-3px] glow-box" />
      </p>
    </div>
  );
}
