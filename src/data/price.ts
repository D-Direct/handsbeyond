import { site } from "@/config/site";
import type { Task } from "./services";
import type { Translator } from "@/i18n/format";

/** Short price label, e.g. "LKR 12,000", "LKR 2,300/hour", "LKR 10,000 + items", "Get quotes". */
export function priceLabel(t: Task, tr: Translator): string {
  if (t.priceType === "quote" || t.price === undefined) return tr("data_price.001");
  const p = `${site.currency} ${t.price.toLocaleString("en-US")}`;
  switch (t.priceType) {
    case "fixed":
      return t.priceNote ? `${p} ${t.priceNote}` : p;
    case "hourly":
      return tr("data_price.002", { p });
    case "errand":
      return `${p} ${t.priceNote ?? "+ items"}`;
    case "contract":
      return tr("data_price.003", { p });
    case "plan":
      return tr("data_price.004", { p });
  }
}
