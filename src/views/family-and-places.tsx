import { FamilyPlacesBoard } from "@/components/hb/FamilyPlacesBoard";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/meta";
import type { Lang } from "@/i18n/config";

export function meta(lang: Lang) {
  const t = getT(lang);
  return pageMeta(lang, null, { title: t("family_and_places.001"), description: t("family_and_places.002"), noindex: true });
}

/** Family & Places: the signed-in customer's saved people and places. */
export default function FamilyAndPlaces({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container">
          <h1 className="fp-title">{t("family_and_places.001")}</h1>
          <p className="lead fp-lead">{t("family_and_places.003")}</p>
          <FamilyPlacesBoard />
        </div>
      </section>
    </div>
  );
}
