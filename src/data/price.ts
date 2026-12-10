import { site } from "@/config/site";
import type { Task } from "./services";

/** Short price label, e.g. "£32", "£6/hour", "£26 + items", "Get quotes". */
export function priceLabel(t: Task): string {
  if (t.priceType === "quote" || t.price === undefined) return "Get quotes";
  const p = `${site.currency}${t.price}`;
  switch (t.priceType) {
    case "fixed":
      return t.priceNote ? `${p} ${t.priceNote}` : p;
    case "hourly":
      return `${p}/hour`;
    case "errand":
      return `${p} ${t.priceNote ?? "+ items"}`;
    case "contract":
      return `${p}/visit`;
    case "plan":
      return `${p}/month`;
  }
}
