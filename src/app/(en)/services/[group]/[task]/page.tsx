import View, { meta, staticParams } from "@/views/service-task";

type Props = { params: Promise<{ group: string; task: string }> };

export const dynamicParams = false;
export const generateStaticParams = staticParams;

export async function generateMetadata({ params }: Props) {
  return meta("en", await params);
}

export default async function Page({ params }: Props) {
  return <View lang="en" params={await params} />;
}
