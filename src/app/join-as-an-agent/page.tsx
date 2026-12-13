import type { Metadata } from "next";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import Link from "next/link";
import { InterestForm } from "@/components/InterestForm";

export const metadata: Metadata = {
  title: "Join as an agent",
  description: "Earn flexible income helping families in your area of Sri Lanka. Retirees, students and part-timers welcome. Training provided.",
  alternates: { canonical: "/join-as-an-agent/" },
};

export default function JoinAsAgent() {
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: "Join as an agent", href: "/join-as-an-agent/" }]} />
      <PageIntro title="Join as an agent">
        Earn flexible income helping families in your area. You choose the jobs you accept, you&apos;re paid for every job plus 100% of tips,
        and we train you at local workshops.
      </PageIntro>
      <div className="mb-8 grid max-w-3xl gap-4 sm:grid-cols-3">
        {[
          ["Flexible", "Accept the jobs that suit your time and area."],
          ["Fair pay", "Clear price for each job, paid on a regular schedule."],
          ["Trained", "Workshops and certification for top agents."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-2xl border border-line bg-white p-5">
            <h2 className="font-semibold">{t}</h2>
            <p className="mt-1 text-sm text-muted">{d}</p>
          </div>
        ))}
      </div>
      <p className="mb-4 max-w-3xl text-sm text-muted">
        To keep families safe, we check your ID and references and meet you for an interview before your first job. You&apos;ll also upload a police clearance report in the agent app.
      </p>
      <div className="mb-10 max-w-3xl rounded-2xl border border-line bg-white p-5">
        <h2 className="font-semibold">Ready to apply?</h2>
        <p className="mt-1 text-sm text-muted">Create your agent account, then add your details. We&apos;ll contact you once our team has checked them.</p>
        <Link href="/sign-in/?mode=signup&type=agent" className="mt-4 inline-flex min-h-12 items-center rounded-lg bg-pine px-6 font-semibold text-white transition hover:bg-leaf">
          Create my agent account
        </Link>
      </div>
      <h2 className="mb-2 font-semibold">Not ready yet? Tell us you&apos;re interested</h2>
      <div className="max-w-3xl"><InterestForm role="agent" /></div>
    </Container>
  );
}
