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

/** Full-screen rotating photos behind the hero text, with dots to pick a photo. */
export function HeroCarousel() {
  const [active, setActive] = useState(0);
  const [restart, setRestart] = useState(0);

  useEffect(() => {
    // Respect visitors who ask their device for less motion.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActive((i) => (i + 1) % slides.length), SECONDS_PER_SLIDE * 1000);
    return () => window.clearInterval(timer);
  }, [restart]);

  return (
    <>
      <div className="hero-slides">
        {slides.map((s, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- static site: plain responsive image
          <img
            key={s.name}
            className={`hero-slide${i === active ? " active" : ""}`}
            src={`/images/${s.name}.webp`}
            srcSet={`/images/${s.name}-960.webp 960w, /images/${s.name}.webp 1536w, /images/${s.name}-full.webp 1672w`}
            sizes="100vw"
            alt={i === active ? s.alt : ""}
            aria-hidden={i !== active}
            fetchPriority={i === 0 ? "high" : "low"}
            loading={i === 0 ? "eager" : "lazy"}
          />
        ))}
      </div>
      <div className="hero-shade" aria-hidden="true" />
      <div className="hero-dots" aria-label="Hero photos">
        {slides.map((s, i) => (
          <button
            key={s.name}
            type="button"
            className={i === active ? "active" : ""}
            aria-label={`Photo ${i + 1}`}
            aria-pressed={i === active}
            onClick={() => {
              setActive(i);
              setRestart((r) => r + 1);
            }}
          />
        ))}
      </div>
    </>
  );
}
