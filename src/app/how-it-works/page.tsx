import type { Metadata } from "next";
import { Container, PageIntro } from "@/components/PageIntro";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { HowItWorksSteps } from "@/components/HowItWorksSteps";
import { BookButton } from "@/components/BookButton";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "How Trusted Hands works: request a task, we assign a vetted local agent in Sri Lanka, they do the job with photo proof, and you pay only once it's done.",
  alternates: { canonical: "/how-it-works/" },
};

const detail = [
  ["1. Ask", [
    "Pick a task from the menu: any task is two taps away.",
    "Say who it's for or where, when, and add notes.",
    "See the price before you commit. For some jobs, agents send you quotes and you choose.",
    "The first time, the person receiving help gets a welcome message explaining who we are and who booked, and is asked for consent.",
  ]],
  ["2. Match", [
    "Our coordinator picks a suitable vetted agent near the place.",
    "Once the agent accepts, you get an Agent assigned card: photo, name, rating, languages, area and screening.",
    "Nothing to approve. You can still ask for a different agent or a quick intro call.",
  ]],
  ["3. Do", [
    "You and your family get an On my way message.",
    "The agent arrives, takes a start photo with a location check, and gives the ID code at the door.",
    "They follow the task checklist. If costs add up, they ask you for more budget with a note, and you approve or decline in one tap.",
  ]],
  ["4. Close", [
    "You get a report with photos, notes, times and receipts.",
    "Confirm the job or raise an issue within 48 hours.",
    "Rate the agent and add an optional tip (100% to them). Unused budget is refunded.",
  ]],
] as const;

export default function HowItWorks() {
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: "How it works", href: "/how-it-works/" }]} />
      <PageIntro title="How it works">Help at home, from anywhere, in four simple stages. You never have to chase anyone.</PageIntro>
      <HowItWorksSteps />
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {detail.map(([title, points]) => (
          <section key={title} className="rounded-2xl border border-line bg-white p-6">
            <h2 className="text-xl font-bold">{title}</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted">
              {points.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </section>
        ))}
      </div>
      <div className="mt-10"><BookButton label="Book a task" /></div>
    </Container>
  );
}
