import type { Metadata } from "next";
import { JobView } from "@/components/hb/JobView";

export const metadata: Metadata = {
  title: "Your request",
  robots: { index: false, follow: false },
};

/** One request: /account/job/?id=<booking id>. */
export default function Job() {
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container job-page">
          <JobView />
        </div>
      </section>
    </div>
  );
}
