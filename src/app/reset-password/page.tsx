import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/hb/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

export default function ResetPassword() {
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container acct-narrow">
          <h1 className="fp-title">Choose a new password</h1>
          <ResetPasswordForm />
        </div>
      </section>
    </div>
  );
}
