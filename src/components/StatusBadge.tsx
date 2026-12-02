import type { Status } from "../data/types.ts";

/** Shown on anything not yet approved (preview builds, and traced draft aircraft in the public build). */
export function StatusBadge({ status }: { status: Status }) {
  if (status === "approved") return null;
  return <span class={`badge ${status === "draft" ? "draft" : "review"}`}>{status === "draft" ? "Draft" : "Needs review"}</span>;
}
