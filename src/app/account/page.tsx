import type { Metadata } from "next";
import { AccountView } from "@/components/hb/AccountView";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};

export default function Account() {
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container">
          <h1 className="fp-title">My account</h1>
          <AccountView />
        </div>
      </section>
    </div>
  );
}
