import { getT } from "@/i18n/server";
import type { Lang } from "@/i18n/config";
import type { TextKey } from "@/i18n/format";

export const steps: [TextKey, TextKey][] = [
  ["components_howitworkssteps.001", "components_howitworkssteps.002"],
  ["components_howitworkssteps.003", "components_howitworkssteps.004"],
  ["components_howitworkssteps.005", "components_howitworkssteps.006"],
  ["components_howitworkssteps.007", "components_howitworkssteps.008"],
];

export function HowItWorksSteps({ lang }: { lang: Lang }) {
  const t = getT(lang);
  return (
    <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map(([h, d], i) => (
        <li key={h} className="rounded-2xl border border-line bg-paper p-5">
          <span className="inline-flex size-7 items-center justify-center rounded-full bg-clay text-sm font-bold text-white">{i + 1}</span>
          <h3 className="mt-3 text-lg font-semibold">{t(h)}</h3>
          <p className="mt-1.5 text-sm leading-6 text-muted">{t(d)}</p>
        </li>
      ))}
    </ol>
  );
}
