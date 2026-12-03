/**
 * Trace aircraft views from the source drawings (data/aircraft/source) into SVG outlines:
 * crop each view, white out dimension lines and text (rectangles or polygons), optionally keep only
 * the largest drawing in the crop, threshold, then vectorise with potrace.
 * Needs ImageMagick (`convert`) and potrace. SVG sources are first rendered to PNG (at 2x) with the
 * pre-installed Playwright Chromium; their crop boxes are in SVG pixels.
 *
 *   npm run aircraft:trace [-- --only <source file>]
 *
 * Output: data/aircraft/traced/<source basename>--<view>.svg (drafts: check each against the
 * source drawing and its printed dimensions before approval).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { tmpdir } from "node:os";
import { arg, p, readJson } from "./lib/paths.ts";

type Box = [number, number, number, number];
/**
 * crop: [x0, y0, x1, y1]. erase: rectangles (4 numbers) or polygons (x, y pairs) to white out.
 * threshold: grey level (%) below which a pixel is line. keep: drop blobs smaller than keep × the largest.
 * rotate: degrees clockwise, so every top view has the nose down and every front view the fin up.
 * bold: thicken lines by this many pixels (for hairline SVG drawings that trace too faint).
 * A file-level "_hide" lists SVG element ids (construction lines crossing the drawing) hidden before rendering.
 */
interface ViewSpec { crop: Box; erase?: number[][]; threshold?: number; keep?: number; rotate?: number; bold?: number }
const views = readJson<Record<string, Record<string, ViewSpec | string | string[]> | string>>(p("data/manual/aircraft-views.json"));
const only = arg("only");
const outDir = p("data/aircraft/traced");
mkdirSync(outDir, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "qk-trace-"));

/** Render an SVG to PNG at `scale` × its natural size (ImageMagick here has no SVG delegate). */
async function rasterise(svgFile: string, out: string, scale: number, hide: string[] = []) {
  const { chromium } = await import("@playwright/test");
  const b = await chromium.launch();
  try {
    // Construction lines (dimension arcs, ground lines) that cross the drawing are hidden by element id.
    const css = hide.map((id) => `[id="${id}"]`).join(",");
    const svg = readFileSync(svgFile, "utf8").replace(/(<svg\b[^>]*>)/, css ? `$1<style>${css}{display:none}</style>` : "$1");
    const num = (k: string) => Number(svg.match(new RegExp(`<svg[^>]*?\\s${k}="([\\d.]+)`))?.[1]);
    const [w, h] = [Math.round(num("width")), Math.round(num("height"))];
    const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    await pg.setContent(`<body style="margin:0;background:#fff"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}" style="display:block;width:${w}px;height:${h}px"></body>`);
    await pg.waitForTimeout(200);
    await pg.screenshot({ path: out, clip: { x: 0, y: 0, width: w, height: h } });
  } finally { await b.close(); }
}

/**
 * Keep only the drawing itself: lines are thickened so a view merges into one blob, then every
 * blob smaller than `keep` × the largest (a neighbouring view, labels, stray marks) is whited out.
 */
function keepLargest(img: string, threshold: number, keep: number) {
  const mask = `${img}.mask.png`;
  const base = [img, "-threshold", `${threshold}%`, "-negate", "-morphology", "Dilate", "Disk:5"];
  const info = execFileSync("convert", [...base, "-define", "connected-components:verbose=true", "-connected-components", "8", "null:"]).toString();
  // Lines like "  3: 120x80+10+20 55.1,60.2 4321 srgb(255,255,255)" (white = drawing, black = background).
  const blobs = [...info.matchAll(/^\s*(\d+): \S+ \S+ (\d+) (?:srgb|gray)\((?:255,255,255|255)\)/gm)].map((m) => ({ id: m[1], area: Number(m[2]) }));
  if (!blobs.length) return;
  const max = Math.max(...blobs.map((b) => b.area));
  // "remove" (not "keep"): with keep, ImageMagick 6 also drops the black background objects.
  const ids = blobs.filter((b) => b.area < keep * max).map((b) => b.id).join(",");
  if (!ids) return;
  execFileSync("convert", [...base, "-define", `connected-components:remove=${ids}`, "-define", "connected-components:mean-color=true", "-connected-components", "8", "-threshold", "50%", mask]);
  execFileSync("convert", [img, "(", mask, "-negate", ")", "-compose", "Lighten", "-composite", img]);
}

try {
  for (const [file, spec] of Object.entries(views)) {
    if (file.startsWith("_") || typeof spec === "string" || (only && only !== file)) continue;
    // SVGs are rendered at 2x so thin lines survive; their boxes are in SVG pixels and scaled here.
    const k = extname(file) === ".svg" ? 2 : 1;
    const src = k === 2 ? join(tmp, "source.png") : p(file);
    if (k === 2) await rasterise(p(file), src, k, Array.isArray(spec._hide) ? spec._hide : []);
    for (const [view, v] of Object.entries(spec)) {
      if (view.startsWith("_") || typeof v === "string" || Array.isArray(v)) continue; // notes, _hide
      const [x0, y0, x1, y1] = v.crop.map((n) => n * k);
      const pt = (x: number, y: number) => `${x * k - x0},${y * k - y0}`;
      const draws = (v.erase ?? []).flatMap((e) => e.length === 4
        ? ["-draw", `rectangle ${pt(e[0], e[1])} ${pt(e[2], e[3])}`]
        : ["-draw", `polygon ${Array.from({ length: e.length / 2 }, (_, i) => pt(e[2 * i], e[2 * i + 1])).join(" ")}`]);
      const crop = join(tmp, `${view}.png`);
      execFileSync("convert", [
        `${src}[0]`, "-flatten", "-colorspace", "Gray", "-crop", `${x1 - x0}x${y1 - y0}+${x0}+${y0}`, "+repage",
        "-fill", "white", "-stroke", "white", ...draws, crop,
      ]);
      if (v.keep) keepLargest(crop, v.threshold ?? 60, v.keep);
      const pbm = join(tmp, `${view}.pbm`);
      execFileSync("convert", [crop, ...(v.rotate ? ["-background", "white", "-rotate", String(v.rotate)] : []), "-resize", `${200 / k}%`, "-threshold", `${v.threshold ?? 60}%`,
        ...(v.bold ? ["-morphology", "Erode", `Disk:${v.bold}`] : []), pbm]);
      const svg = join(tmp, `${view}.svg`);
      execFileSync("potrace", [pbm, "-s", "--flat", "-t", "8", "-O", "0.4", "-o", svg]);
      const name = `${basename(file, extname(file))}--${view}.svg`;
      // Keep potrace's geometry; drop its comment header and fixed colour so CSS can style the outline.
      const out = readFileSync(svg, "utf8").replace(/<metadata>[\s\S]*?<\/metadata>\n?/, "").replace(/fill="#000000"/g, 'fill="currentColor"');
      writeFileSync(join(outDir, name), out);
      console.log(`${name}: ${Math.round(out.length / 1024)} KB`);
    }
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
