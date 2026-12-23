import * as React from "react";
import { cn } from "../../lib/cn";

export interface SplashProps {
  /** Logo asset URL (from brand config, e.g. brand.logoUrl). */
  logoSrc: string;
  /** Accessible label, e.g. brand.productName. */
  label: string;
  className?: string;
}

// Full-page boot splash: the brand mark, centered, shown before the app shell mounts. Distinct
// from Skeleton (which fills content areas after the shell is up) — this is the "app is starting"
// screen. Brand-agnostic: the app passes logoSrc in, same seam as <Sidebar logoUrl>. `animate-pulse`
// is the same soft breathe as Skeleton so the loading vocabulary stays consistent; plain <img>
// keeps this package framework-agnostic (no next/image).
export function Splash({ logoSrc, label, className }: SplashProps) {
  return (
    <div
      role="status"
      aria-label={`${label} loading`}
      className={cn("grid min-h-dvh place-items-center bg-background", className)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- DS package, no next/image */}
      <img src={logoSrc} alt={label} className="h-16 w-auto animate-splash-pulse select-none" />
    </div>
  );
}
