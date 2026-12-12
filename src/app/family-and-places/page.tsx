import type { Metadata } from "next";
import { FamilyPlacesBoard } from "@/components/hb/FamilyPlacesBoard";

export const metadata: Metadata = {
  title: "Family & Places",
  description: "Save the people receiving help and the places our agents travel to.",
  robots: { index: false, follow: false },
};

/** Family & Places (PREVIEW with sample data; becomes a signed-in page later). */
export default function FamilyAndPlaces() {
  return (
    <div className="hb">
      <div className="fp-note">Preview of the signed-in customer page. Sample names and places; anything you add stays in this browser tab only.</div>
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
