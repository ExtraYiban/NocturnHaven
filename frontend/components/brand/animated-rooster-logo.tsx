import { cn } from "cn";
import type { CSSProperties } from "react";

import { site } from "@/lib/site";

export type RoosterLogoVariant = "full" | "icon" | "monochrome" | "static";
export type RoosterLogoSize = "sm" | "md" | "lg" | "xl" | number;

interface AnimatedRoosterLogoProps {
  variant?: RoosterLogoVariant;
  size?: RoosterLogoSize;
  animated?: boolean;
  className?: string;
  tone?: "dark" | "light";
  decorative?: boolean;
  label?: string;
  siteName?: string;
}

const EMBLEM_WIDTH: Record<Exclude<RoosterLogoSize, number>, number> = {
  sm: 44,
  md: 56,
  lg: 72,
  xl: 96,
};

function resolveWidth(size: RoosterLogoSize): number {
  return typeof size === "number" ? size : EMBLEM_WIDTH[size];
}

/**
 * Lambang ayam jantan buatan sendiri: tiga bulu jengger sebagai gerakan khas,
 * leher melengkung, sertaDetail ukiran batik yang muncul sesaat. Semua bagian
 * yang bergerak berada di dalam SVG yang sama, sehingga bulu tidak pernah
 * terlepas dari tubuh.
 */
function RoosterArtwork() {
  return (
    <svg viewBox="0 0 96 112" aria-hidden="true" focusable="false">
      <circle className="nh-orbit" cx="48" cy="57" r="43" />

      <g className="nh-batik" aria-hidden="true">
        <path d="M17 90l4-4 4 4-4 4z" />
        <path d="M71 96l4-4 4 4-4 4z" />
        <path d="M44 14l3-3 3 3-3 3z" />
      </g>

      <g className="nh-tail" aria-hidden="true">
        <path d="M33 88C18 80 13 63 21 47c4-8 11-12 18-11" />
        <path d="M37 92c-12-5-18-17-15-30" />
        <path d="M42 95c-8-3-13-10-13-18" />
      </g>

      <path className="nh-body" d="M30 87c-9-11-6-28 9-37 13-8 28-1 34 13 6 15-2 31-18 35-12 3-21-2-25-11z" />
      <path className="nh-body-inner" d="M38 83c-4-10 1-20 11-25 9-4 18 1 21 10" />

      <g className="nh-head">
        <path className="nh-neck" d="M49 57c-4-12-2-22 6-29 5-5 12-6 17-2" />
        <path className="nh-head-shape" d="M62 29c0-8 7-13 14-11 6 2 9 8 6 13-4 6-12 7-17 3-2-1-3-3-3-5z" />
        <path className="nh-beak" d="M81 25l9 2-9 3z" />
        <circle className="nh-eye" cx="74" cy="25" r="1.7" />

        <g className="nh-comb" aria-hidden="true">
          <g className="nh-feather nh-feather--1" style={{ transformOrigin: "69px 20px" }}>
            <path className="nh-feather-line" d="M69 21c-6-6-9-12-4-18 5 4 7 10 7 17z" />
            <path className="nh-feather-detail" d="M69 18c-3-5-4-9-2-12" />
            <path className="nh-shimmer nh-shimmer--1" d="M69 21c-6-6-9-12-4-18 5 4 7 10 7 17z" />
          </g>
          <g className="nh-feather nh-feather--2" style={{ transformOrigin: "75px 19px" }}>
            <path className="nh-feather-line" d="M75 20c-3-8-2-14 3-19 4 6 3 12 1 18z" />
            <path className="nh-feather-detail" d="M76 17c-1-6-1-10 2-13" />
            <path className="nh-shimmer nh-shimmer--2" d="M75 20c-3-8-2-14 3-19 4 6 3 12 1 18z" />
          </g>
          <g className="nh-feather nh-feather--3" style={{ transformOrigin: "81px 21px" }}>
            <path className="nh-feather-line" d="M81 22c2-8 6-13 10-15 0 7-3 13-7 16z" />
            <path className="nh-feather-detail" d="M82 20c2-5 5-8 7-10" />
            <path className="nh-shimmer nh-shimmer--3" d="M81 22c2-8 6-13 10-15 0 7-3 13-7 16z" />
          </g>
        </g>
      </g>

      <path className="nh-sheen" d="M28 93c13 8 30 3 37-10 7-13 3-26-8-33" />
    </svg>
  );
}

export function AnimatedRoosterLogo({
  variant = "full",
  size = "sm",
  animated,
  className,
  tone = "dark",
  decorative = false,
  label,
  siteName = site.name,
}: AnimatedRoosterLogoProps) {
  const width = resolveWidth(size);
  const hasWordmark = variant === "full" || variant === "static";
  const isAnimated = animated ?? variant !== "static";
  const resolvedLabel = label ?? siteName;

  const style = { "--nh-emblem-width": `${width}px` } as CSSProperties;
  const accessibility = decorative
    ? ({ "aria-hidden": true } as const)
    : hasWordmark
      ? ({} as const)
      : ({ role: "img", "aria-label": resolvedLabel } as const);

  return (
    <span
      className={cn(
        "nh-rooster",
        `nh-rooster--${variant}`,
        `nh-rooster--${tone}`,
        className,
      )}
      data-animated={isAnimated ? "true" : "false"}
      data-blink={width >= 64 ? "true" : "false"}
      style={style}
      {...accessibility}
    >
      <span className="nh-rooster__emblem">
        <RoosterArtwork />
      </span>
      {hasWordmark && (
        <span className="nh-rooster__wordmark">
          <span className="nh-rooster__name">{siteName}</span>
          <span className="nh-rooster__subtitle">Hotel dan Kamar Mewah</span>
        </span>
      )}
    </span>
  );
}
