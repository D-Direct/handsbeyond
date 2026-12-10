"use client";

import { useEffect, useState } from "react";

/** Hero photos, in the order they are shown. The first one loads straight away. */
const slides = [
  { name: "hero-cleaning", alt: "A Hands Beyond agent cleaning a living room in Sri Lanka" },
  { name: "hero-caregiver", alt: "A Hands Beyond agent holding hands with a smiling elderly woman on a veranda" },
  { name: "hero-delivery", alt: "A Hands Beyond agent arriving at a home with groceries and keys" },
];

/** Seconds each photo stays on screen. */
const SECONDS_PER_SLIDE = 6.5;

export function HeroSlides() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    // Respect visitors who ask their device for less motion.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActive((i) => (i + 1) % slides.length), SECONDS_PER_SLIDE * 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <>
      {slides.map((s, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- static site: plain responsive image
        <img
          key={s.name}
          src={`/images/${s.name}.webp`}
          srcSet={`/images/${s.name}-960.webp 960w, /images/${s.name}.webp 1536w, /images/${s.name}-full.webp 1672w`}
          sizes="100vw"
          alt={i === active ? s.alt : ""}
          aria-hidden={i !== active}
          fetchPriority={i === 0 ? "high" : "low"}
          loading={i === 0 ? "eager" : "lazy"}
          className={`absolute inset-0 -z-20 h-full w-full object-cover object-[70%_center] transition-opacity duration-[1400ms] ease-in-out motion-reduce:transition-none md:object-center ${
            i === active ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
    </>
  );
}
