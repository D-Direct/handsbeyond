/**
 * Home page "What do you need help with?" section: categories and tasks.
 *
 * Wording is from the approved design preview and is a SAMPLE (to be reviewed
 * with the team). Prices are set to $0 until the team confirms them. Later this list will be loaded
 * from the database; the shape below is what the page expects.
 *  - Categories show as the buttons along the top.
 *  - Tasks show as cards (2 per row, any number) with a preview on the right.
 */

export type HomeTask = {
  /** Card title and preview heading. */
  title: string;
  /** The matching task in the database (its slug), so "Request this task" picks it in the form. */
  taskSlug?: string;
  /** One-line summary under the card title. */
  sub: string;
  /** Shown as a tag in the preview, e.g. "⏱ ~60–90 mins". */
  duration: string;
  /** Sample price tag in the preview. */
  price: string;
  /** Preview paragraph. */
  desc: string;
  /** "What you get" ticks in the preview. */
  checks: string[];
};

export type HomeCategory = {
  /** Short id used by the page. */
  key: string;
  /** Matching service group page, e.g. /services/look-after-family/. */
  groupSlug: string;
  label: string;
  tasks: HomeTask[];
};

export const homeCategories: HomeCategory[] = [
  {
    "key": "family",
    "groupSlug": "look-after-family",
    "label": "Look after family",
    "tasks": [
      {
        "title": "Welfare visit & check-in",
        "taskSlug": "welfare-visit",
        "sub": "In-person wellness visit, chat & household check",
        "duration": "⏱ ~60–90 mins",
        "price": "Est. $0 USD",
        "desc": "A warm, respectful home visit to check on your parents' wellbeing, medications, groceries, and home safety—followed by a photo & voice summary.",
        "checks": [
          "Door-code check on arrival",
          "Check fridge, pantry & medication supply",
          "15-min video call setup with you if desired",
          "Start & finish photos sent via WhatsApp/email"
        ]
      },
      {
        "title": "Doctor escort & hospital bystander",
        "taskSlug": "doctor-escort",
        "sub": "Clinic transport, channeling support & ward care",
        "duration": "⏱ 3–4 hours",
        "price": "Est. $0 USD",
        "desc": "Reliable accompaniment to specialist appointments, lab tests, or hospital admissions so your parents never navigate queues alone.",
        "checks": [
          "Door-to-door transport coordination",
          "Queue management & prescription collection",
          "Clear summary of doctor's instructions",
          "Receipt photos for any pharmacy/lab payments"
        ]
      },
      {
        "title": "Phone, Wi-Fi & tech setup",
        "taskSlug": "phone-and-tech-help",
        "sub": "Fix WhatsApp, router, Dialog/SLT TV or banking app",
        "duration": "⏱ ~60 mins",
        "price": "Est. $0 USD",
        "desc": "Patient, hands-on troubleshooting when your parents' phone, video calling, or home broadband stops working.",
        "checks": [
          "Router & Dialog/SLT connection check",
          "WhatsApp, Zoom & phone updates",
          "Test video call with you before leaving",
          "Simple written notes left beside the phone"
        ]
      },
      {
        "title": "Almsgiving (Dana) & religious support",
        "taskSlug": "almsgiving-support",
        "sub": "Coordinate temple offerings, catering & logistics",
        "duration": "⏱ Half-day",
        "price": "Est. $0 USD",
        "desc": "On-the-ground help arranging family Dana, Pirikara offerings, temple coordination, and meal delivery on your behalf.",
        "checks": [
          "Temple booking & monk transport coordination",
          "Itemized purchase of Pirikara & dry rations",
          "Setup assistance at home or temple",
          "Full photo documentation of the offering"
        ]
      }
    ]
  },
  {
    "key": "home",
    "groupSlug": "look-after-my-home",
    "label": "Look after my home",
    "tasks": [
      {
        "title": "House check & airing out",
        "taskSlug": "house-check",
        "sub": "Inspect vacant home, open windows, check damp/leaks",
        "duration": "⏱ ~60–90 mins",
        "price": "Est. $0 USD",
        "desc": "Routine inspection of an unoccupied family house to prevent dampness, pest issues, and security lapses.",
        "checks": [
          "Check roof ceilings for water leaks",
          "Open windows & run fans for ventilation",
          "Flush toilets & check water pump/tank",
          "Perimeter, gate & lock photo verification"
        ]
      },
      {
        "title": "Deep house & garden cleaning",
        "taskSlug": "house-cleaning",
        "sub": "Indoor cleaning, sweeping & monsoon gutter prep",
        "duration": "⏱ 3–4 hours",
        "price": "Est. $0 USD",
        "desc": "Thorough indoor refresh and garden tidy-up before you fly home or to keep the family compound neat.",
        "checks": [
          "Sweep, mop & dust all bedrooms and living areas",
          "Clear leaves from roof gutters & drains",
          "Trim overgrown garden edges",
          "Before-and-after photos of every room"
        ]
      },
      {
        "title": "Technician & CCTV supervision",
        "taskSlug": "technician-visit",
        "sub": "Meet plumber, electrician, AC or CCTV technician",
        "duration": "⏱ 2–3 hours",
        "price": "Est. $0 USD",
        "desc": "Someone trustworthy on site to let technicians in, monitor repair quality, and verify the fix before you pay.",
        "checks": [
          "Verify technician arrival & supervise work",
          "Video call you for repair quote approval",
          "Test repaired appliance/CCTV feed",
          "Lock up securely upon completion"
        ]
      },
      {
        "title": "Parked vehicle care",
        "taskSlug": "parked-vehicle-care",
        "sub": "Start engine, check tire pressure & short drive",
        "duration": "⏱ ~45 mins",
        "price": "Est. $0 USD",
        "desc": "Keep your car battery charged and tires healthy while you are living overseas.",
        "checks": [
          "Warm up engine for 15–20 minutes",
          "Check tire pressure, fluids & dashboard alerts",
          "Short compound/lane movement to prevent flat spots",
          "Dashboard & exterior photo report"
        ]
      }
    ]
  },
  {
    "key": "property",
    "groupSlug": "manage-my-property",
    "label": "Manage my property",
    "tasks": [
      {
        "title": "Construction progress monitoring",
        "taskSlug": "construction-monitoring",
        "sub": "Independent photo/video audit of site milestones",
        "duration": "⏱ ~90 mins",
        "price": "Est. $0 USD",
        "desc": "Unbiased eyes on your building or renovation project in Sri Lanka before releasing contractor stage payments.",
        "checks": [
          "High-res photos & walkthrough video of work",
          "Verify material brands & quantities on site",
          "Speak with site foreman & log notes",
          "Photo report sent after the visit"
        ]
      },
      {
        "title": "Land & boundary inspection",
        "taskSlug": "property-inspection",
        "sub": "Check bare land, boundary fences & encroachment",
        "duration": "⏱ ~90 mins",
        "price": "Est. $0 USD",
        "desc": "Physical visit to bare land or estates to verify boundary posts, clearing status, and neighbor activity.",
        "checks": [
          "Walk the full perimeter with photos",
          "Photo check of boundary stones/fencing",
          "Check for unauthorized dumping or clearing",
          "Optional Grama Niladhari neighborhood check"
        ]
      },
      {
        "title": "Rental & Airbnb turnover",
        "taskSlug": "airbnb-management",
        "sub": "Key handover, inventory check & cleaning prep",
        "duration": "⏱ 2–3 hours",
        "price": "Est. $0 USD",
        "desc": "Smooth on-the-ground coordination for short-term guests or long-term tenant move-ins and inspections.",
        "checks": [
          "Meter readings & inventory photo log",
          "Guest/tenant key handover & walkthrough",
          "Coordinate linen & cleaning reset",
          "Damage & condition report sent immediately"
        ]
      }
    ]
  },
  {
    "key": "errands",
    "groupSlug": "run-an-errand",
    "label": "Run an errand",
    "tasks": [
      {
        "title": "Grocery, medicine & market run",
        "taskSlug": "buy-and-deliver",
        "sub": "Keells/Cargills, Osusala pharmacy or Pola fresh goods",
        "duration": "⏱ ~90 mins",
        "price": "Est. $0 USD",
        "desc": "Hand-picked groceries, fresh produce, or prescription refills delivered straight to your family's kitchen.",
        "checks": [
          "Check expiry dates & fresh produce quality",
          "Itemized store/pharmacy receipt uploaded",
          "Unpack heavy items indoors for elders",
          "Delivery confirmation photo"
        ]
      },
      {
        "title": "Buy & courier abroad",
        "taskSlug": "buy-and-send-abroad",
        "sub": "Source local Sri Lankan items & ship via DHL/EMS",
        "duration": "⏱ 2–3 hours",
        "price": "Est. $0 USD",
        "desc": "Source spices, books, Ayurvedic items, or custom tailoring in Sri Lanka and dispatch them to your overseas address.",
        "checks": [
          "Source & photo-confirm items before purchase",
          "Secure packaging & customs form completion",
          "Dispatch via DHL/FedEx/SL Post EMS",
          "Tracking number & airway bill photo shared"
        ]
      }
    ]
  },
  {
    "key": "paperwork",
    "groupSlug": "handle-paperwork",
    "label": "Handle paperwork",
    "tasks": [
      {
        "title": "Land Registry & deed extract",
        "taskSlug": "land-registry-search",
        "sub": "Folios, title extracts & municipal tax checks",
        "duration": "⏱ Half-day",
        "price": "Est. $0 USD",
        "desc": "Save a flight home—our coordinator visits the Land Registry or Municipal Council to apply for and collect certified extracts.",
        "checks": [
          "Submit application & official stamp fees",
          "Track processing & collect certified copies",
          "High-res PDF scan sent immediately",
          "Original documents couriered or stored safely"
        ]
      },
      {
        "title": "Notary, translation & utility follow-up",
        "taskSlug": "notary-and-translation",
        "sub": "CEB, Water Board, SLT & certified translations",
        "duration": "⏱ 2–3 hours",
        "price": "Est. $0 USD",
        "desc": "In-person follow-up at utility offices, banks, or sworn translators to clear bottlenecks that cannot be solved by phone.",
        "checks": [
          "In-person queue & counter submission",
          "Live call if your verbal confirmation is needed",
          "Stamped acknowledgment receipt photo",
          "Next-step timeline confirmed"
        ]
      }
    ]
  },
  {
    "key": "travel",
    "groupSlug": "get-around",
    "label": "Get around",
    "tasks": [
      {
        "title": "BIA Airport pickup / drop",
        "taskSlug": "airport-pickup-and-drop",
        "sub": "Reliable, vetted driver for family or arriving guests",
        "duration": "⏱ Transfer",
        "price": "Est. $0 USD",
        "desc": "Punctual, vetted vehicle transfer from Bandaranaike International Airport with arrival updates sent to you.",
        "checks": [
          "Flight tracking & name-board meet at arrivals",
          "Driver profile shared before pickup",
          "Luggage assistance to the front door",
          "Safe arrival photo/message confirmation"
        ]
      },
      {
        "title": "Vetted driver for the day",
        "taskSlug": "driver-for-the-day",
        "sub": "Dedicated driver for family errands or day trips",
        "duration": "⏱ Full day",
        "price": "Est. $0 USD",
        "desc": "A courteous, screened driver to take your parents to weddings, temple visits, or multi-stop errands.",
        "checks": [
          "Clean, air-conditioned vehicle",
          "Patient assistance for elderly passengers",
          "Trip start & end updates",
          "Transparent fuel/mileage breakdown"
        ]
      }
    ]
  }
];
