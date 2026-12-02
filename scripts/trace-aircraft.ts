/**
 * Trace aircraft views from the source drawings (data/aircraft/source) into SVG outlines:
 * crop each view, white out dimension lines and text (rectangles or polygons), threshold, then vectorise with potrace.
 * Needs ImageMagick (`convert`) and potrace. SVG sources are first rendered to PNG at their own
 * size with the pre-installed Playwright Chromium, so crop boxes are in SVG pixels.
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
const views = readJson<Record<string, Record<string, { crop: Box; erase?: number[][]; threshold?: number }> | string>>(p("data/manual/aircraft-views.json"));
const only = arg("only");
const outDir = p("data/aircraft/traced");
mkdirSync(outDir, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "qk-trace-"));
/** Render an SVG to PNG at its natural size (ImageMagick here has no SVG delegate). */
async function rasterise(svgFile: string, out: string) {
  const { chromium } = await import("@playwright/test");
  const b = await chromium.launch();
  try {
    const svg = readFileSync(svgFile, "utf8");
    const num = (k: string) => Number(svg.match(new RegExp(`<svg[^>]*?\\s${k}="([\\d.]+)`))?.[1]);
    const [w, h] = [Math.round(num("width")), Math.round(num("height"))];
    const pg = await b.newPage({ viewport: { width: w, height: h } });
    await pg.setContent(`<body style="margin:0;background:#fff"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}" style="display:block;width:${w}px;height:${h}px"></body>`);
    await pg.waitForTimeout(200);
    await pg.screenshot({ path: out, clip: { x: 0, y: 0, width: w, height: h } });
  } finally { await b.close(); }
}

try {
  for (const [file, spec] of Object.entries(views)) {
    if (file.startsWith("_") || typeof spec === "string" || (only && only !== file)) continue;
    let src = p(file);
    if (extname(file) === ".svg") { src = join(tmp, "source.png"); await rasterise(p(file), src); }
    for (const [view, v] of Object.entries(spec)) {
      const [x0, y0, x1, y1] = v.crop;
      // Four numbers: a rectangle. More: a polygon (x, y pairs), for slanted dimension lines.
      const draws = (v.erase ?? []).flatMap((e) => e.length === 4
        ? ["-draw", `rectangle ${e[0] - x0},${e[1] - y0} ${e[2] - x0},${e[3] - y0}`]
        : ["-draw", `polygon ${e.reduce<string[]>((acc, n, i) => (i % 2 ? [...acc.slice(0, -1), `${acc[acc.length - 1]},${n - y0}`] : [...acc, `${n - x0}`]), []).join(" ")}`]);
      const pbm = join(tmp, `${view}.pbm`);
      execFileSync("convert", [
        src, "-flatten", "-colorspace", "Gray", "-crop", `${x1 - x0}x${y1 - y0}+${x0}+${y0}`, "+repage",
        "-fill", "white", "-stroke", "white", ...draws,
        "-resize", "200%", "-threshold", `${v.threshold ?? 60}%`, pbm,
      ]);
      const svg = join(tmp, `${view}.svg`);
      execFileSync("potrace", [pbm, "-s", "--flat", "-t", "4", "-O", "0.4", "-o", svg]);
      const name = `${basename(file, extname(file))}--${view}.svg`;
      // Keep potrace's geometry; drop its comment header and fixed colour so CSS can style the outline.
      const out = readFileSync(svg, "utf8").replace(/<metadata>[\s\S]*?<\/metadata>\n?/, "").replace(/fill="#000000"/g, 'fill="currentColor"');
      writeFileSync(join(outDir, name), out);
      console.log(`${name}: ${Math.round(out.length / 1024)} KB`);
    }
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
