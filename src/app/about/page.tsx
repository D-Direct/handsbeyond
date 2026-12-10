import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const metadata: Metadata = {
  title: "About us",
  description: "Trusted Hands connects families with vetted local agents in Sri Lanka, and creates flexible local jobs for retirees, students and part-timers.",
  alternates: { canonical: "/about/" },
};

export default function About() {
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: "About us", href: "/about/" }]} />
      <PageIntro title="About Trusted Hands">Help at home, from anywhere.</PageIntro>
      <div className="max-w-3xl space-y-4 text-lg leading-8 text-muted">
        <p>
          Many Sri Lankan families live far apart. Parents stay at home while children work abroad, houses stand empty, and simple things like a
          doctor&apos;s visit, a document or a broken pump become hard to arrange from a distance.
        </p>
        <p>
          Trusted Hands connects you with vetted local agents who can be there when you can&apos;t, with proof of every visit and payment held
          until the job is done. It works for people in Sri Lanka too, whenever you need a reliable extra pair of hands.
        </p>
        <p>
          We also create flexible, fairly paid local work for retirees, students and part-timers, with training through local workshops.{" "}
          <Link href="/join-as-an-agent/" className="font-semibold text-leaf hover:underline">Join as an agent</Link>.
        </p>
      </div>
    </Container>
  );
}
