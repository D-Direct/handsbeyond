import type { Metadata } from "next";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const metadata: Metadata = {
  title: "Trust & safety",
  description:
    "How Trusted Hands keeps your family safe: screened agents, consent from the person receiving help, ID codes at the door, proof photos and payment held until the job is done.",
  alternates: { canonical: "/trust-and-safety/" },
};

const items = [
  ["Screened agents", "Every agent passes an identity check, police report, references and an interview before their first job. They are rated after every job, and low ratings are reviewed by a person."],
  ["Consent first", "Before the first visit, the person receiving help gets a welcome message: who we are, who booked, and a request for permission for visits and photos. Nobody turns up unannounced."],
  ["ID code at the door", "Before each visit, the person receiving help gets the agent's photo and a short ID code. They ask for the code before opening the door."],
  ["Proof of every visit", "Agents take a start photo with a location check on arrival, follow a checklist, and send finish photos and notes. Receipts are uploaded for anything bought."],
  ["Your money is held", "You pay when you request, but the money is held. The agent is paid only after you confirm the job, or 48 hours after it's done if you raise no issue."],
  ["Privacy", "Photos and details are only visible to you, the assigned agent and our coordinator. We follow Sri Lanka's Personal Data Protection Act."],
];

export default function TrustAndSafety() {
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: "Trust & safety", href: "/trust-and-safety/" }]} />
      <PageIntro title="Trust & safety">The people you care about deserve help they can trust. This is how we earn it.</PageIntro>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {items.map(([t, d]) => (
          <section key={t} className="rounded-2xl border border-line bg-white p-6">
            <h2 className="text-lg font-semibold">{t}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{d}</p>
          </section>
        ))}
      </div>
    </Container>
  );
}
