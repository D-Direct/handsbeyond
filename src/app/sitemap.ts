import type { MetadataRoute } from "next";
import { allGroups } from "@/data/services";
import { site } from "@/config/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/services/", "/how-it-works/", "/trust-and-safety/", "/pricing/", "/faq/", "/about/", "/contact/", "/join-as-an-agent/", "/apply/", "/register-interest/", "/privacy/"];
  const groupPages = allGroups.map((g) => `/services/${g.slug}/`);
  const taskPages = allGroups.flatMap((g) => g.tasks.map((t) => `/services/${g.slug}/${t.slug}/`));
  return [...pages, ...groupPages, ...taskPages].map((p) => ({
    url: site.url + p,
    changeFrequency: "monthly",
    priority: p === "/" ? 1 : p.split("/").length > 4 ? 0.7 : 0.8,
  }));
}
