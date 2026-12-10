import Link from "next/link";
import { groups, urgentGroup } from "@/data/services";
import { site } from "@/config/site";
import { BookButton } from "@/components/BookButton";
import { Hero } from "@/components/Hero";
import { faqs } from "@/data/faqs";

export default function Home() {
  return (
    <>
      <Hero />

      {/* Services: fills one screen on desktop (Urgent help banner, 7 group tiles, Book again). */}
      <section
        id="services"
        className="flex scroll-mt-0 flex-col px-5 py-12 md:px-[clamp(32px,5.5vw,104px)] lg:min-h-[calc(100svh-4rem)] lg:py-10"
      >
        <h2 className="text-[28px] font-bold leading-tight sm:text-4xl 2xl:text-5xl">What do you need help with?</h2>
        <p className="mt-1.5 text-base text-muted sm:text-lg">Pick a need, then a task. Any task is two taps away.</p>

        <Link
          href={`/services/${urgentGroup.slug}/`}
          className="mt-6 flex items-center justify-between gap-4 rounded-2xl border-2 border-clay bg-blush px-6 py-5 transition hover:bg-[#f8e3d9]"
        >
          <span>
            <span className="block text-lg font-semibold text-ember sm:text-xl">Urgent help now</span>
            <span className="text-sm text-muted sm:text-base">{urgentGroup.tileText}</span>
          </span>
          <span aria-hidden="true" className="text-2xl font-semibold text-ember">→</span>
        </Link>

        <div className="mt-4 grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:auto-rows-fr lg:grid-cols-4">
          {groups.map((g) => (
            <Link
              key={g.slug}
              href={`/services/${g.slug}/`}
              className="group flex min-h-[140px] flex-col rounded-2xl border border-line bg-white p-5 transition hover:border-leaf hover:shadow-md 2xl:p-6"
            >
              <h3 className="text-xl font-semibold 2xl:text-2xl">{g.name}</h3>
              <p className="mt-2 text-sm leading-6 text-muted 2xl:text-base 2xl:leading-7">{g.tileText ?? g.tasks.map((t) => t.name).join(" · ")}</p>
              <span className="mt-auto pt-4 text-sm font-semibold text-leaf group-hover:underline">
                {g.tasks.length > 1 ? `See ${g.tasks.length} tasks →` : "Tell us what you need →"}
              </span>
            </Link>
          ))}
          <Link
            href={site.bookingEnabled ? `${site.bookingPath}/again/` : "/register-interest/"}
            className="group flex min-h-[140px] flex-col rounded-2xl border border-sage bg-mint p-5 transition hover:border-leaf hover:shadow-md 2xl:p-6"
          >
            <h3 className="text-xl font-semibold 2xl:text-2xl">Book again</h3>
            <p className="mt-2 text-sm leading-6 text-muted 2xl:text-base 2xl:leading-7">
              {site.bookingEnabled
                ? "Your recent tasks, one tap to repeat."
                : "Coming soon: repeat a task you've booked before in one tap."}
            </p>
            <span className="mt-auto pt-4 text-sm font-semibold text-leaf group-hover:underline">
              {site.bookingEnabled ? "See recent tasks →" : "Register interest →"}
            </span>
          </Link>
        </div>
      </section>

      {/* Why trust us: its own band, clearly separate from the services. */}
      <section className="border-y border-line bg-white px-5 py-16 md:px-[clamp(32px,5.5vw,104px)]">
        <h2 className="text-2xl font-bold sm:text-3xl">Why families trust Hands Beyond</h2>
        <p className="mt-2 max-w-2xl text-muted">The people you care about deserve help they can trust. This is how we earn it.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            ["Vetted agents", "ID, police report, references and an interview before the first job. Rated after every job."],
            ["Proof of every visit", "Start photo with a location check, a task checklist, and finish photos and notes sent to you."],
            ["Money held safely", "You pay upfront, but the agent is paid only after the job is confirmed, or 48 hours after it's done."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-line bg-paper p-6">
              <h3 className="text-lg font-semibold">{t}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-6">
          <Link href="/trust-and-safety/" className="font-semibold text-leaf hover:underline">How we keep your family safe →</Link>
        </p>
      </section>

      <section className="bg-forest py-12 text-white">
        <div className="grid items-center gap-6 px-5 md:px-[clamp(32px,5.5vw,104px)] md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Be first to book when we launch</h2>
            <p className="mt-2 text-white/80">Register your interest and tell us where you need help. We&apos;ll let you know as soon as booking opens.</p>
          </div>
          <BookButton label="Book a task" className="!min-h-12 !bg-clay px-6 !text-base hover:!bg-[#b35d43]" />
        </div>
      </section>

      <section className="px-5 md:px-[clamp(32px,5.5vw,104px)] py-16">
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
      </section>
    </>
  );
}
