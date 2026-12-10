import type { Metadata } from "next";
import { site } from "@/config/site";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: "How Trusted Hands uses the details you give us.",
  alternates: { canonical: "/privacy/" },
};

// DRAFT: to be replaced by the lawyer-approved, PDPA-compliant notice before bookings open.
export default function Privacy() {
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: "Privacy", href: "/privacy/" }]} />
      <PageIntro title="Privacy notice" />
      <div className="max-w-3xl space-y-4 leading-7 text-muted">
        <p>
          When you register your interest or contact us, we collect the details you type in the form: your name, email, phone number (optional),
          where you live, the area you need help in, and your message.
        </p>
        <p>
          We use these details only to reply to you and to tell you when {site.name} opens in your area. We don&apos;t sell them or share them
          for marketing. They are stored securely with our database provider.
        </p>
        <p>
          You can ask us to see, correct or delete your details at any time by emailing{" "}
          <a href={`mailto:${site.email}`} className="text-leaf underline">{site.email}</a>.
        </p>
        <p className="text-sm">A full privacy notice under Sri Lanka&apos;s Personal Data Protection Act will be published before bookings open.</p>
      </div>
    </Container>
  );
}
