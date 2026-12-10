import type { Metadata } from "next";
import { site } from "@/config/site";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { InterestForm } from "@/components/InterestForm";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Get in touch with Trusted Hands about trusted local help in Sri Lanka.",
  alternates: { canonical: "/contact/" },
};

export default function Contact() {
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: "Contact", href: "/contact/" }]} />
      <PageIntro title="Contact us">
        Email us at{" "}
        <a href={`mailto:${site.email}`} className="font-semibold text-leaf underline">{site.email}</a>, or send a message below and we&apos;ll reply
        within 2 working days.
      </PageIntro>
      <div className="max-w-3xl"><InterestForm /></div>
    </Container>
  );
}
