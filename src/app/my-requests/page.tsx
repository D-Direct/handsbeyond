import type { Metadata } from "next";
import { MyRequestsView } from "@/components/hb/AccountView";

export const metadata: Metadata = {
  title: "My Requests",
  robots: { index: false, follow: false },
};

/** My Requests: the signed-in customer's requests (same list as on My account). */
export default function MyRequests() {
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container">
          <h1 className="fp-title">My Requests</h1>
          <MyRequestsView />
        </div>
      </section>
    </div>
  );
}
