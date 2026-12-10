import type { Metadata } from "next";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { InterestForm } from "@/components/InterestForm";

export const metadata: Metadata = {
  title: "Register your interest",
  description: "Be the first to know when Trusted Hands opens bookings in your area of Sri Lanka.",
  alternates: { canonical: "/register-interest/" },
};

export default function RegisterInterest() {
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: "Register interest", href: "/register-interest/" }]} />
      <PageIntro title="Register your interest">
        Booking opens soon. Tell us where you need help and what you&apos;d book first, and we&apos;ll let you know as soon as we launch in your area.
      </PageIntro>
      <div className="max-w-3xl"><InterestForm /></div>
    </Container>
  );
}
