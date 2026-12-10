import Image from "next/image";
import Link from "next/link";
import icon from "@/app/icon.png";

export function Logo({ light = true }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Trusted Hands at home, home page">
      <Image src={icon} alt="" width={32} height={32} className="rounded-lg" priority />
      <span className={light ? "text-white" : "text-ink"}>
        <span className="font-display block text-[16px] font-bold leading-none tracking-wide">TRUSTED HANDS</span>
        <span className="mt-1 block text-[10px] font-medium uppercase leading-none tracking-[0.14em] opacity-80">at home</span>
      </span>
    </Link>
  );
}
