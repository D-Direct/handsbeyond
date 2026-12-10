import Link from "next/link";
import { BookButton } from "./BookButton";
import { steps } from "./HowItWorksSteps";
import { HeroSlides } from "./HeroSlides";

/** Home page hero: photo, headline, calls to action and the 4-step strip. */
export function Hero() {
  return (
    <section className="relative isolate flex min-h-[calc(100svh-6.5rem)] flex-col overflow-hidden bg-forest text-white md:min-h-[calc(100svh-4rem)]">
      {/* Rotating photos (cleaning first). */}
      <HeroSlides />
      {/* Dark green shade so the words stay readable over the photo. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(8,34,23,0.5)_0%,rgba(8,34,23,0.7)_45%,rgba(8,34,23,0.92)_100%)] md:bg-[linear-gradient(90deg,rgba(8,34,23,0.9)_0%,rgba(8,34,23,0.68)_30%,rgba(13,34,24,0.2)_55%,rgba(13,34,24,0)_72%),linear-gradient(180deg,rgba(5,18,12,0)_55%,rgba(5,18,12,0.6)_100%)]"
      />

      <div className="flex w-full flex-1 flex-col px-5 pt-10 pb-8 md:px-[clamp(32px,5.5vw,104px)] md:pt-10 md:pb-10">
        <div className="flex flex-1 items-center">
          <div className="max-w-[560px] 2xl:max-w-[680px]">
          <p className="inline-block rounded-full border border-clay/50 bg-clay/25 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] backdrop-blur-sm">
            Help at home, from anywhere
          </p>
          <h1 className="mt-4 text-[34px] font-bold leading-[1.12] tracking-[-0.02em] sm:text-[44px] lg:text-[48px] 2xl:text-[60px]">
            Trusted local help for the people &amp; places you care about.
          </h1>
          <p className="mt-4 max-w-[500px] text-base leading-7 text-white/85 sm:text-lg 2xl:max-w-[600px] 2xl:text-xl 2xl:leading-8">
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
          </div>
        </div>

        {/* How it works strip */}
        <div className="mt-10">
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
