import { site } from "@/config/site";
import type { Task } from "./services";

/** Short price label, e.g. "LKR 12,000", "LKR 2,300/hour", "LKR 10,000 + items", "Get quotes". */
export function priceLabel(t: Task): string {
  if (t.priceType === "quote" || t.price === undefined) return "Get quotes";
  const p = `${site.currency} ${t.price.toLocaleString("en-US")}`;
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
