import type { CSSProperties } from "react";

export function Skeleton({ w = "100%", h = 16, r, style }: {
  w?: number | string;
  h?: number;
  r?: number;
  style?: CSSProperties;
}) {
  return (
    <div
      className="skeleton"
      aria-hidden
      style={{ width: w, height: h, ...(r !== undefined ? { borderRadius: r } : {}), ...style }}
    />
  );
}
