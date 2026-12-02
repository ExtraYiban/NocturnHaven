import type { ReactNode } from "react";

import { cn } from "cn";

export function NeoChip({
  children,
  tone = "paper",
  className,
}: {
  children: ReactNode;
  tone?: "paper" | "gold" | "ink";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "neo-chip",
        tone === "gold" && "neo-bg-gold",
        tone === "ink" && "neo-bg-ink",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function NeoSectionHeading({
  index,
  kicker,
  title,
  description,
}: {
  index: string;
  kicker: string;
  title: string;
  description: string;
}) {
  return (
    <header className="border-b-[3px] border-[#161614] pb-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="neo-chip neo-bg-ink">{index}</span>
        <span className="font-mono text-sm font-extrabold uppercase tracking-[0.16em]">
          {kicker}
        </span>
      </div>
      <h2 className="mt-4 max-w-4xl text-4xl font-black uppercase leading-[0.95] tracking-[-0.035em] sm:text-5xl">
        {title}
      </h2>
      <p className="mt-4 max-w-3xl text-base leading-8 text-[#3c3a34]">{description}</p>
    </header>
  );
}

export function CodeBlock({
  title,
  code,
  className,
}: {
  title: string;
  code: string;
  className?: string;
}) {
  return (
    <figure className={cn("neo-code", className)}>
      <figcaption className="neo-code__bar">
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 border border-[#f3efe4] bg-[#d9c08a]"
        />
        <span className="font-mono text-sm font-bold tracking-[0.07em] text-[#d9c08a]">
          {title}
        </span>
      </figcaption>
      <pre tabIndex={0} aria-label={`Cuplikan kode dari ${title}`}>
        {code}
      </pre>
    </figure>
  );
}

export function FileRef({ children }: { children: ReactNode }) {
  return (
    <code className="border border-[#161614] bg-[#f3efe4] px-1.5 py-0.5 font-mono text-sm font-bold text-[#161614]">
      {children}
    </code>
  );
}
