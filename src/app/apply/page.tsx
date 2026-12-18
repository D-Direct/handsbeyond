import type { Metadata } from "next";
import { AgentApplyForm } from "@/components/hb/AgentApplyForm";

export const metadata: Metadata = {
  title: "Become a Hands Beyond agent",
  description: "Earn flexible income helping families in your area of Sri Lanka. Leave your name and WhatsApp number and our team will contact you.",
  alternates: { canonical: "/apply/" },
};

/** Short agent recruitment page for social ads and flyer QR codes: handsbeyond.com/apply */
export default function Apply() {
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container acct-narrow">
          <p className="eyebrow">Join our team</p>
          <h1 className="fp-title">Become a Hands Beyond agent</h1>
          <p className="muted" style={{ margin: "0 0 20px" }}>
            Earn flexible income helping families in your area. You choose the jobs you accept. Leave your details and our team will
            contact you on WhatsApp.
          </p>
          <AgentApplyForm />
        </div>
      </section>
    </div>
  );
}
