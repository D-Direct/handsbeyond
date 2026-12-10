import Link from "next/link";
import { BookButton } from "./BookButton";
import { steps } from "./HowItWorksSteps";

/** Home page hero: photo, headline, calls to action and the 4-step strip. */
export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-forest text-white">
      {/* Photo. Smaller file on phones; loaded first because it's the biggest thing on screen. */}
      <img
        src="/images/hero-caregiver.webp"
        srcSet="/images/hero-caregiver-960.webp 960w, /images/hero-caregiver.webp 1536w"
        sizes="100vw"
        alt="A Hands Beyond agent holding hands with a smiling elderly woman on a Sri Lankan veranda"
        fetchPriority="high"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_center] md:object-right"
      />
      {/* Dark green shade so the words stay readable over the photo. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(8,34,23,0.55)_0%,rgba(8,34,23,0.75)_45%,rgba(8,34,23,0.96)_100%)] md:bg-[linear-gradient(90deg,rgba(8,34,23,0.97)_0%,rgba(9,39,27,0.9)_32%,rgba(13,34,24,0.45)_62%,rgba(13,34,24,0.05)_85%)]"
      />

      <div className="mx-auto max-w-6xl px-5 pt-14 pb-8 md:pt-12 md:pb-8">
        <div className="max-w-[560px]">
          <p className="inline-block rounded-full border border-clay/50 bg-clay/25 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] backdrop-blur-sm">
            Help at home, from anywhere
          </p>
          <h1 className="mt-4 text-[34px] font-bold leading-[1.12] tracking-[-0.02em] sm:text-[44px] lg:text-[48px]">
            Trusted local help for the people &amp; places you care about.
          </h1>
          <p className="mt-4 max-w-[500px] text-base leading-7 text-white/85 sm:text-lg">
            Vetted agents across Sri Lanka for welfare visits, house checks, errands and paperwork, with photo proof of every visit.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="#services"
              className="inline-flex min-h-12 items-center rounded-lg bg-clay px-6 text-base font-semibold text-white shadow-[0_8px_24px_rgba(0,0,0,0.2)] transition hover:bg-[#b35d43]"
            >
              Find help →
            </Link>
            <BookButton
              label="Book a task"
              className="!min-h-12 !text-base border border-white/35 !bg-white/5 px-6 backdrop-blur-sm hover:!bg-white/15"
            />
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/85">
            {["Screened & ID-checked agents", "Photo proof every visit", "Payment held until done"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span aria-hidden="true" className="text-clay">✓</span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* How it works strip */}
        <div className="mt-14 md:mt-10">
          <div className="mb-3 flex items-baseline gap-4">
            <h2 className="text-sm font-semibold">How it works</h2>
            <Link href="/how-it-works/" className="text-sm text-white/80 underline-offset-4 hover:text-white hover:underline">
              Learn more →
            </Link>
          </div>
          <ol className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {steps.map(([title, body], i) => (
              <li key={title} className="rounded-xl border border-white/15 bg-white/[0.09] p-4 backdrop-blur-md">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full bg-clay px-2.5 py-1 text-[11px] font-bold leading-none">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="text-[15px] font-semibold">{title}</h3>
                </div>
                <p className="mt-2 text-xs leading-[1.5] text-white/80 sm:text-[13px]">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
