import View, { meta } from "@/views/register-interest";
import { asLang } from "@/i18n/config";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return meta(asLang((await params).lang));
}

export default async function Page({ params }: Props) {
  return <View lang={asLang((await params).lang)} />;
}
