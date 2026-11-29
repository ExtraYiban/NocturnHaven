interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  light?: boolean;
}

export function SectionHeading({ eyebrow, title, description, light = false }: SectionHeadingProps) {
  return (
    <div>
      <p className={light ? "text-xs uppercase tracking-[0.36em] text-gold" : "eyebrow"}>
        {eyebrow}
      </p>
      <h2
        className={`editorial-title mt-4 signature-rule ${light ? "text-white" : "text-charcoal"}`}
      >
        {title}
      </h2>
      {description && (
        <p className={`editorial-lead mt-6 ${light ? "text-beige" : ""}`}>{description}</p>
      )}
    </div>
  );
}
