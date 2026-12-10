import Link from "next/link";
import { groups, urgentGroup } from "@/data/services";
import { site } from "@/config/site";
import { Container } from "@/components/PageIntro";
import { BookButton } from "@/components/BookButton";
import { HowItWorksSteps } from "@/components/HowItWorksSteps";
import { faqs } from "@/data/faqs";

export default function Home() {
  return (
    <>
      {/* Above the fold: everything a visitor needs on one desktop screen. */}
      <Container className="pt-6 pb-10 sm:pt-8">
        <h1 className="text-[28px] font-bold leading-tight sm:text-4xl">What do you need help with?</h1>
        <p className="mt-1.5 text-base text-muted sm:text-lg">
          Trusted, vetted local agents across Sri Lanka for the people and places you care about. Pick a need, then a task.
        </p>

        <Link
          href={`/services/${urgentGroup.slug}/`}
          className="mt-5 flex items-center justify-between gap-4 rounded-2xl border-2 border-clay bg-blush px-5 py-4 transition hover:bg-[#f8e3d9]"
        >
          <span>
            <span className="block text-lg font-semibold text-ember">Urgent help now</span>
            <span className="text-sm text-muted">{urgentGroup.tileText}</span>
          </span>
          <span aria-hidden="true" className="text-2xl font-semibold text-ember">→</span>
        </Link>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((g) => (
            <Link
              key={g.slug}
              href={`/services/${g.slug}/`}
              className="flex min-h-[116px] flex-col gap-2 rounded-2xl border border-line bg-white px-[18px] py-4 transition hover:border-leaf hover:shadow-sm"
            >
              <h2 className="text-lg font-semibold sm:text-xl">{g.name}</h2>
              <p className="text-[13px] leading-[1.45] text-muted">{g.tileText ?? g.tasks.map((t) => t.name).join(" · ")}</p>
            </Link>
          ))}
          <Link
            href={site.bookingEnabled ? `${site.bookingPath}/again/` : "/register-interest/"}
            className="flex min-h-[116px] flex-col gap-2 rounded-2xl border border-sage bg-mint px-[18px] py-4 transition hover:border-leaf"
          >
            <h2 className="text-lg font-semibold sm:text-xl">Book again</h2>
            <p className="text-[13px] leading-[1.45] text-muted">
              {site.bookingEnabled
                ? "Your recent tasks, one tap to repeat."
                : "Coming soon: repeat a task you've booked before in one tap. Register interest to be first."}
            </p>
          </Link>
        </div>
      </Container>

      <section className="border-y border-line bg-white py-12">
        <Container>
          <h2 className="text-2xl font-bold sm:text-3xl">How it works</h2>
          <p className="mt-2 max-w-2xl text-muted">From a request to a photo report, without you having to chase anyone.</p>
          <HowItWorksSteps />
          <Link href="/how-it-works/" className="mt-6 inline-block font-semibold text-leaf hover:underline">More about how it works →</Link>
        </Container>
      </section>

      <Container className="grid gap-6 py-12 md:grid-cols-3">
        {[
          ["Vetted agents", "ID, police report, references and an interview before the first job. Rated after every job."],
          ["Proof of every visit", "Start photo with a location check, a task checklist, and finish photos and notes sent to you."],
          ["Money held safely", "You pay upfront, but the agent is paid only after the job is confirmed, or 48 hours after it's done."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-2xl border border-line bg-white p-6">
            <h2 className="text-lg font-semibold">{t}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{d}</p>
          </div>
        ))}
        <p className="md:col-span-3">
          <Link href="/trust-and-safety/" className="font-semibold text-leaf hover:underline">How we keep your family safe →</Link>
        </p>
      </Container>

      <section className="bg-forest py-12 text-white">
        <Container className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Be first to book when we launch</h2>
            <p className="mt-2 text-white/80">Register your interest and tell us where you need help. We&apos;ll let you know as soon as booking opens.</p>
          </div>
          <BookButton label="Book a task" className="bg-clay hover:!bg-[#b35d43]" />
        </Container>
      </section>

      <Container className="py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">Common questions</h2>
        <dl className="mt-6 grid gap-6 md:grid-cols-2">
          {faqs.slice(3, 7).map((f) => (
            <div key={f.q}>
              <dt className="font-semibold">{f.q}</dt>
              <dd className="mt-1.5 text-sm leading-6 text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
        <Link href="/faq/" className="mt-6 inline-block font-semibold text-leaf hover:underline">All FAQs →</Link>
      </Container>
    </>
  );
}
