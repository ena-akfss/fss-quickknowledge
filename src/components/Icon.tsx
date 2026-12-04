/**
 * Icons: Font Awesome Free (icons CC BY 4.0, https://fontawesome.com/license/free),
 * rendered as inline SVG from the icon definitions (no web font, no network).
 */
import {
  faHouse, faMap as faMapSolid, faLayerGroup, faPlane, faMountain, faBook, faSun, faMoon, faDesktop,
  faAnglesLeft, faAnglesRight, faXmark, faMagnifyingGlass, faFilter, faFilePdf, faTriangleExclamation, faBars,
  faEarthAmericas, faArrowUpRightFromSquare, faCheck, faPrint, faDownload, faUpload, faBullseye, faSliders,
  faIdCard, faFlag, faArrowUpFromBracket, faSquarePlus, faEllipsisVertical, faCopy, faBookmark, faGlasses, faLock, faChevronLeft, faChevronRight, faRotateRight, faRulerHorizontal, faMobileScreen, faArrowRight, faArrowLeft, faPlus, faMinus, faCircleInfo, faCompass,
} from "@fortawesome/free-solid-svg-icons";
import { faMap } from "@fortawesome/free-regular-svg-icons";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";

const ICONS = {
  home: faHouse, map2: faMapSolid, cards: faLayerGroup, plane: faPlane, mountain: faMountain, book: faBook,
  sun: faSun, moon: faMoon, desktop: faDesktop, collapse: faAnglesLeft, expand: faAnglesRight, x: faXmark,
  search: faMagnifyingGlass, filter: faFilter, fileText: faFilePdf, alert: faTriangleExclamation, menu: faBars,
  world: faEarthAmericas, map: faMap, external: faArrowUpRightFromSquare, check: faCheck, printer: faPrint,
  download: faDownload, upload: faUpload, target: faBullseye, adjustments: faSliders, cardsPrint: faIdCard,
  arrowRight: faArrowRight, arrowLeft: faArrowLeft, plus: faPlus, minus: faMinus, info: faCircleInfo, compass: faCompass, layers: faLayerGroup, flag: faFlag, share: faArrowUpFromBracket, addHome: faSquarePlus, kebab: faEllipsisVertical, copy: faCopy, bookmark: faBookmark, readingList: faGlasses, lock: faLock, chevronLeft: faChevronLeft, chevronRight: faChevronRight, reload: faRotateRight, phone: faMobileScreen,
  ruler: faRulerHorizontal,
} satisfies Record<string, IconDefinition>;
export type IconName = keyof typeof ICONS;

/** Decorative unless a label is given. Sized to the text by default. */
export function Icon({ name, size = 18, label }: { name: IconName; size?: number; label?: string }) {
  const [w, h, , , path] = ICONS[name].icon;
  const d = Array.isArray(path) ? path.join(" ") : path;
  return (
    <span class="icon-wrap" aria-hidden={label ? undefined : "true"} role={label ? "img" : undefined} aria-label={label}>
      <svg class="icon" viewBox={`0 0 ${w} ${h}`} width={size} height={size} fill="currentColor" focusable="false">
        <path d={d} />
      </svg>
    </span>
  );
}
