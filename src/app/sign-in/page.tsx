import type { Metadata } from "next";
import { SignInForm } from "@/components/hb/SignInForm";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in or create your Hands Beyond account.",
  robots: { index: false, follow: false },
};

export default function SignIn() {
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container acct-narrow">
          <h1 className="fp-title">Welcome</h1>
          <p className="lead fp-lead">Sign in to save the people and places you care about, and send requests in a few taps.</p>
          <SignInForm />
        </div>
      </section>
    </div>
  );
}
