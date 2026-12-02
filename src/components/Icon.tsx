import home from "@tabler/icons/outline/home.svg?raw";
import map2 from "@tabler/icons/outline/map-2.svg?raw";
import cards from "@tabler/icons/outline/cards.svg?raw";
import plane from "@tabler/icons/outline/plane.svg?raw";
import mountain from "@tabler/icons/outline/mountain.svg?raw";
import book from "@tabler/icons/outline/book.svg?raw";
import sun from "@tabler/icons/outline/sun.svg?raw";
import moon from "@tabler/icons/outline/moon.svg?raw";
import desktop from "@tabler/icons/outline/device-desktop.svg?raw";
import collapse from "@tabler/icons/outline/layout-sidebar-left-collapse.svg?raw";
import expand from "@tabler/icons/outline/layout-sidebar-left-expand.svg?raw";
import x from "@tabler/icons/outline/x.svg?raw";
import search from "@tabler/icons/outline/search.svg?raw";
import filter from "@tabler/icons/outline/filter.svg?raw";
import fileText from "@tabler/icons/outline/file-text.svg?raw";
import alert from "@tabler/icons/outline/alert-triangle.svg?raw";
import menu from "@tabler/icons/outline/menu-2.svg?raw";
import world from "@tabler/icons/outline/world.svg?raw";
import map from "@tabler/icons/outline/map.svg?raw";
import external from "@tabler/icons/outline/external-link.svg?raw";
import check from "@tabler/icons/outline/check.svg?raw";
import printer from "@tabler/icons/outline/printer.svg?raw";
import download from "@tabler/icons/outline/download.svg?raw";
import upload from "@tabler/icons/outline/upload.svg?raw";
import target from "@tabler/icons/outline/target.svg?raw";
import adjustments from "@tabler/icons/outline/adjustments-horizontal.svg?raw";
import cardsPrint from "@tabler/icons/outline/id.svg?raw";

const ICONS = { home, map2, cards, plane, mountain, book, sun, moon, desktop, collapse, expand, x, search, filter, fileText, alert, menu, world, map, external, check, printer, download, upload, target, adjustments, cardsPrint };
export type IconName = keyof typeof ICONS;

/** Tabler outline icon, thin stroke, decorative unless a label is given. */
export function Icon({ name, size = 20, label }: { name: IconName; size?: number; label?: string }) {
  const svg = ICONS[name]
    .replace(/width="24"/, `width="${size}"`)
    .replace(/height="24"/, `height="${size}"`)
    .replace(/stroke-width="2"/, 'stroke-width="1.5"')
    .replace(/class="[^"]*"/, 'class="icon"');
  return (
    <span class="icon-wrap" aria-hidden={label ? undefined : "true"} role={label ? "img" : undefined} aria-label={label}
      dangerouslySetInnerHTML={{ __html: svg }} />
  );
}
