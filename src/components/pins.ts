/**
 * Map pin shapes: each facility group has its own shape AND colour, so the
 * meaning never depends on colour alone.
 */
import type { FacilityType } from "../data/types.ts";

export type PinGroup = "airport" | "seaplane" | "heliport" | "military" | "site";

export const PIN_GROUP: Record<FacilityType, PinGroup> = {
  airport: "airport",
  seaplane_base: "seaplane",
  heliport: "heliport",
  military_airfield: "military",
  weather_station: "site",
  comm_outlet: "site",
  navaid: "site",
  other: "site",
};

export const PIN_STYLE: Record<PinGroup, { label: string; color: string; shape: "circle" | "triangle" | "square" | "diamond" | "ring" }> = {
  airport: { label: "Airport", color: "#2b62a8", shape: "circle" },
  seaplane: { label: "Seaplane base", color: "#0f7f8a", shape: "triangle" },
  heliport: { label: "Heliport", color: "#8a5a12", shape: "square" },
  military: { label: "Military", color: "#5b4a8a", shape: "diamond" },
  site: { label: "Weather or radio site", color: "#55534d", shape: "ring" },
};

/** Path for a shape in a 0..16 box (used by both canvas pins and the SVG legend). */
export function shapePath(shape: string): string {
  switch (shape) {
    case "triangle": return "M8 2 L14.5 14 L1.5 14 Z";
    case "square": return "M3 3 H13 V13 H3 Z";
    case "diamond": return "M8 1.5 L14.5 8 L8 14.5 L1.5 8 Z";
    default: return "M8 2.5 A5.5 5.5 0 1 1 7.99 2.5 Z";
  }
}

export function pinImage(group: PinGroup, ratio = 2): { width: number; height: number; data: Uint8ClampedArray } {
  const size = 20 * ratio;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.scale(ratio * 1.25, ratio * 1.25);
  const { color, shape } = PIN_STYLE[group];
  const path = new Path2D(shapePath(shape));
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke(path);
  if (shape === "ring") {
    ctx.lineWidth = 2.5; ctx.strokeStyle = color; ctx.stroke(path);
    ctx.fillStyle = "#ffffff"; ctx.fill(path);
    ctx.lineWidth = 2.2; ctx.strokeStyle = color; ctx.stroke(path);
  } else {
    ctx.fillStyle = color; ctx.fill(path);
    ctx.lineWidth = 1; ctx.strokeStyle = "#ffffff"; ctx.stroke(path);
  }
  const img = ctx.getImageData(0, 0, size, size);
  return { width: size, height: size, data: img.data };
}
