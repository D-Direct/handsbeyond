import View, { meta, staticParams } from "@/views/service-task";
import { asLang } from "@/i18n/config";

type Props = { params: Promise<{ group: string; task: string } & { lang: string }> };

export const dynamicParams = false;
export const generateStaticParams = staticParams;

export async function generateMetadata({ params }: Props) {
  const p = await params;
  return meta(asLang(p.lang), p);
}

export default async function Page({ params }: Props) {
  const p = await params;
  return <View lang={asLang(p.lang)} params={p} />;
}
