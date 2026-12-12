import type { Metadata } from "next";
import { FamilyPlacesBoard } from "@/components/hb/FamilyPlacesBoard";

export const metadata: Metadata = {
  title: "Family & Places",
  description: "Save the people receiving help and the places our agents travel to.",
  robots: { index: false, follow: false },
};

/** Family & Places: the signed-in customer's saved people and places. */
export default function FamilyAndPlaces() {
  return (
    <div className="hb">
      <section className="fp-page">
        <div className="container">
          <h1 className="fp-title">Family &amp; Places</h1>
          <p className="lead fp-lead">Save the people receiving help and the places our agents travel to. Next time, just pick them.</p>
          <FamilyPlacesBoard />
        </div>
      </section>
    </div>
  );
}
