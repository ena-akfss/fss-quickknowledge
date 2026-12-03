/** pdf.js worker, with the polyfills evaluated first (imports run in order). */
import "./polyfills.ts";
import "pdfjs-dist/legacy/build/pdf.worker.mjs";
