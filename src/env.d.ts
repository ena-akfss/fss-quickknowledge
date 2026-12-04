/// <reference types="vite/client" />
declare const __QK_BUILD__: "public" | "preview";
declare module "*.svg?raw" { const s: string; export default s; }
interface ImportMetaEnv { readonly VITE_CARTO_KEY?: string; readonly VITE_FORMSPREE_FORM?: string }
