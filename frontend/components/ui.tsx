import type { ReactNode } from "react";

/** Big mono section title followed by a hairline that fills the row. */
export function SectionHeading({ id, children, action }: { id: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-8 gap-y-4">
      <h2
        id={id}
        className="font-mono text-4xl font-extrabold leading-none tracking-tighter text-foreground sm:text-[56px]"
      >
        {children}
      </h2>
      <span aria-hidden className="h-px min-w-10 flex-1 bg-border" />
      {action}
    </div>
  );
}

/** Page intro: a shell prompt line, a mono title with a neon cursor and an optional lead. */
export function PageHeader({
  prompt,
  title,
  description,
  action,
  size = "lg",
}: {
  prompt: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  size?: "lg" | "md";
}) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
      <div className="flex min-w-0 flex-col gap-3.5">
        <p className="font-mono text-sm text-muted-foreground">
          <span className="text-primary">$</span> {prompt}
        </p>
        <h1
          className={`font-mono font-extrabold leading-none tracking-tighter ${
            size === "lg" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl"
          }`}
        >
          {title}
          <span className="text-primary glow-text">_</span>
        </h1>
        {description && <p className="max-w-[620px] text-lg text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return <span className="chip">{children}</span>;
}

/** Label + control stacked, with the label in small mono. */
export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-mono text-[13px] text-muted-foreground">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
