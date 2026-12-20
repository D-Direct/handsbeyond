"use client";

import { useState } from "react";

/** Home page questions, passed in already in the page's language. */
export function FaqList({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number[]>([]);
  const toggle = (i: number) => setOpen((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]));
  return (
    <div className="faq-list">
      {faqs.map((f, i) => {
        const isOpen = open.includes(i);
        return (
          <div key={f.q} className={`faq${isOpen ? " open" : ""}`}>
            <button type="button" aria-expanded={isOpen} onClick={() => toggle(i)}>
              {f.q}
              <span>{isOpen ? "−" : "+"}</span>
            </button>
            <div className="faq-answer">{f.a}</div>
          </div>
        );
      })}
    </div>
  );
}
