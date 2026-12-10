import Link from "next/link";
import { nav } from "@/config/site";
import { Logo } from "./Logo";
import { BookButton } from "./BookButton";

export function Header() {
  return (
    <header className="bg-forest text-white">
      <div className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3 md:h-16 md:px-[clamp(32px,5.5vw,104px)] md:py-0">
        <Logo />
        <nav aria-label="Main" className="order-3 -mx-2 flex w-full gap-1 overflow-x-auto text-sm md:order-none md:w-auto">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-md px-2 py-2 text-white/90 hover:bg-white/10 hover:text-white">
              {n.label}
            </Link>
          ))}
        </nav>
        <BookButton label="Book a task" className="!min-h-10 !px-4 !py-2 bg-leaf" />
      </div>
    </header>
  );
}
