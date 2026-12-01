import type { Status } from "../data/types.ts";

/** Visible only in preview builds; the public build contains approved records only. */
export function StatusBadge({ status }: { status: Status }) {
  if (status === "approved") return null;
  return <span class={`badge ${status === "draft" ? "draft" : "review"}`}>{status === "draft" ? "Draft" : "Needs review"}</span>;
}
