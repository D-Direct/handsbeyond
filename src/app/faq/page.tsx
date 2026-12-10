import type { Metadata } from "next";
import { faqs } from "@/data/faqs";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "Answers to common questions about Trusted Hands: booking, agents, safety, payments and prices in Sri Lanka.",
  alternates: { canonical: "/faq/" },
};

export default function Faq() {
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: "FAQs", href: "/faq/" }]} />
      <PageIntro title="Frequently asked questions" />
      <div className="max-w-3xl divide-y divide-line rounded-2xl border border-line bg-white">
        {faqs.map((f) => (
          <details key={f.q} className="group px-5 py-4">
            <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-4 font-semibold">
              {f.q}
              <span aria-hidden="true" className="text-leaf transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 leading-7 text-muted">{f.a}</p>
          </details>
        ))}
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
    </Container>
  );
}
