/**
 * The service catalogue: task groups and tasks.
 * Source: "Trusted Hands - Tasks & Pricing.xlsx" (Tasks sheet, Group column)
 * and the customer mockup.
 *
 * SAMPLE PRICES ARE EXAMPLES ONLY, in Sri Lankan rupees (LKR). Change the `price` numbers here and every
 * page updates. Price types:
 *   fixed    – one price agreed upfront
 *   hourly   – rate per hour, pay for actual time
 *   errand   – agent fee plus the cost of items (spending cap, receipts)
 *   contract – price per visit on a regular schedule
 *   plan     – monthly subscription
 *   quote    – agents send prices; no set price
 */

export type PriceType = "fixed" | "hourly" | "errand" | "contract" | "plan" | "quote";

export type Task = {
  slug: string;
  name: string;
  /** One line used on tiles, lists and Google results. */
  summary: string;
  /** A short paragraph for the task page. */
  intro: string;
  /** What the agent does, as bullet points. */
  includes: string[];
  priceType: PriceType;
  /** Sample price (number only). Ignored for quote. */
  price?: number;
  /** Extra words after the price, e.g. "+ official fees". */
  priceNote?: string;
};

export type Group = {
  slug: string;
  name: string;
  /** Short line for the home page tile. */
  tileText?: string;
  /** Text for the group page and Google. */
  description: string;
  tasks: Task[];
};

export const priceTypeLabel: Record<PriceType, string> = {
  fixed: "Fixed price",
  hourly: "Hourly rate",
  errand: "Fee + items",
  contract: "Regular visits",
  plan: "Monthly plan",
  quote: "Get quotes",
};

export const priceTypeExplainer: Record<PriceType, string> = {
  fixed:
    "One price, shown upfront before you commit. The agent may suggest a different price once, with a reason; you approve it or we find another agent.",
  hourly:
    "You pay for the actual time, from the agent's check-in to check-out. We hold an estimate plus a small buffer, and refund anything unused.",
  errand:
    "You pay the agent's fee plus the cost of the items. You set a spending cap, the agent uploads receipts, and any unused money is refunded.",
  contract:
    "A set number of visits on a regular schedule, each with photo proof. Billed every two weeks; pause or cancel any time.",
  plan: "A monthly plan that bundles regular visits at a lower price than booking each one separately.",
  quote:
    "Describe the job and up to 3 vetted agents or partners send a price. They can't see each other's prices. You only pay once you pick one.",
};

export const groups: Group[] = [
  {
    slug: "look-after-family",
    name: "Look after family",
    description:
      "Caring help for parents and relatives in Sri Lanka: welfare visits, doctor escorts, hospital bystanders, tech help, almsgiving and pet visits, with photo updates to you.",
    tasks: [
      {
        slug: "welfare-visit",
        name: "Welfare visit",
        summary: "A visit to check wellbeing and medication, with an update and photos.",
        intro:
          "A vetted local agent visits your parent or relative at home, checks how they are, makes sure they have their medication and food, and sends you a short update with photos the same day.",
        includes: [
          "Friendly visit of up to 1 hour",
          "Wellbeing, medication and food check",
          "Help with small things while there",
          "Written update and photos sent to you",
        ],
        priceType: "fixed",
        price: 12000,
      },
      {
        slug: "doctor-escort",
        name: "Doctor escort",
        summary: "Go with them to a medical appointment, up to 3 hours.",
        intro:
          "An agent accompanies your family member to a doctor, clinic or hospital appointment, helps with registration and waiting, takes notes, and brings them home safely.",
        includes: [
          "Pick-up and return home",
          "Help with registration, queues and pharmacy",
          "Notes from the appointment sent to you",
          "Up to 3 hours",
        ],
        priceType: "fixed",
        price: 18000,
      },
      {
        slug: "hospital-bystander",
        name: "Hospital bystander",
        summary: "Someone to stay with a patient in hospital.",
        intro:
          "A trusted bystander stays with your family member in hospital, keeps them company, speaks to nurses, and keeps you informed, by the hour or for the day.",
        includes: [
          "Company and practical help at the bedside",
          "Liaising with nurses and staff",
          "Regular updates to you",
          "Day or night shifts",
        ],
        priceType: "hourly",
        price: 1900,
      },
      {
        slug: "phone-and-tech-help",
        name: "Phone & tech help",
        summary: "Set up a phone or device and show them how to use it.",
        intro:
          "An agent sets up a phone, tablet or video calling for your relative and patiently walks them through it, so you can stay in touch more easily.",
        includes: [
          "Set-up of phone, tablet or apps",
          "WhatsApp and video calling set up",
          "Simple step-by-step guidance",
          "A test call with you",
        ],
        priceType: "fixed",
        price: 11500,
      },
      {
        slug: "almsgiving-support",
        name: "Almsgiving support",
        summary: "Coordinate a dāna or almsgiving locally, up to 4 hours.",
        intro:
          "An agent helps arrange a dāna or almsgiving on your family's behalf: coordinating with the temple, arranging food and items, and sending you photos.",
        includes: [
          "Coordination with the temple or caterer",
          "Buying and delivering items (item budget)",
          "On-the-day help, up to 4 hours",
          "Photos sent to you",
        ],
        priceType: "fixed",
        price: 21000,
        priceNote: "+ items",
      },
      {
        slug: "pet-visits",
        name: "Pet visits",
        summary: "Feed, walk and check on pets while you're away.",
        intro:
          "An agent visits to feed, walk and check on your pets, and sends you a photo so you know they're well.",
        includes: ["Feeding and fresh water", "A walk or play", "Quick tidy of the pet area", "Photo update"],
        priceType: "fixed",
        price: 7000,
      },
      {
        slug: "monthly-care-plan",
        name: "Monthly care plan",
        summary: "Regular welfare visits each month, at a lower price.",
        intro:
          "A monthly plan for peace of mind: regular welfare visits to your parent or relative by the same trusted agent where possible, with an update after every visit.",
        includes: [
          "Two welfare visits a month (more on request)",
          "The same agent where possible",
          "Update and photos after each visit",
          "Pause or cancel any time",
        ],
        priceType: "plan",
        price: 22000,
      },
    ],
  },
  {
    slug: "look-after-my-home",
    name: "Look after my home",
    description:
      "Help for your house in Sri Lanka while you're away: house checks with photo reports, cleaning, pool and garden care, minor repairs and technician visits.",
    tasks: [
      {
        slug: "house-check",
        name: "House check",
        summary: "A 12-point check of your house with a photo report.",
        intro:
          "An agent visits your empty or rented house, runs a 12-point check (doors, windows, leaks, power, water, garden, security) and sends you a photo report.",
        includes: ["12-point checklist", "Photos of every room and outside", "Report sent to you the same day", "Flags anything that needs fixing"],
        priceType: "fixed",
        price: 11000,
      },
      {
        slug: "house-cleaning",
        name: "House cleaning",
        summary: "Clean the home, paid by the hour.",
        intro: "A vetted cleaner cleans your home, once or regularly, with before and after photos.",
        includes: ["General or deep cleaning", "Before and after photos", "One-off or regular visits", "Cleaning supplies on request"],
        priceType: "hourly",
        price: 2300,
      },
      {
        slug: "pool-cleaning",
        name: "Pool cleaning",
        summary: "Regular pool cleaning on a monthly contract.",
        intro:
          "Regular pool cleaning, for example twice a week for a month, with photo proof after every visit.",
        includes: ["Skimming, brushing and vacuuming", "Chemical check", "Photo proof each visit", "Weekly or twice-weekly"],
        priceType: "contract",
        price: 5500,
      },
      {
        slug: "garden-and-monsoon-prep",
        name: "Garden & monsoon prep",
        summary: "Garden upkeep, gutters and storm preparation.",
        intro:
          "Keep the garden tidy and get the property ready for the monsoon: cutting, clearing gutters and drains, and securing loose items.",
        includes: ["Grass cutting and weeding", "Gutter and drain clearing", "Securing loose items before storms", "Before and after photos"],
        priceType: "hourly",
        price: 2300,
      },
      {
        slug: "minor-repairs",
        name: "Minor repairs",
        summary: "Small fixes at your property, priced by local agents.",
        intro:
          "Leaking tap, broken lock, loose tiles? Describe the job and local agents send you a price. You choose, and get photos when it's done.",
        includes: ["Quotes from up to 3 agents", "Parts bought with receipts", "Before and after photos", "Pay only once you choose"],
        priceType: "quote",
      },
      {
        slug: "technician-visit",
        name: "Technician visit (e.g. CCTV)",
        summary: "We find a technician, let them in and manage the fix.",
        intro:
          "When something breaks, such as CCTV, water pumps or electrics, an agent finds a technician, lets them in, stays while they work and makes sure it's fixed.",
        includes: ["Finding a reliable technician", "Letting them in and staying on site", "Checking the work is done", "Receipts and photos sent to you"],
        priceType: "quote",
      },
    ],
  },
  {
    slug: "manage-my-property",
    name: "Manage my property",
    description:
      "Property management help in Sri Lanka for owners abroad: inspections, construction monitoring, Airbnb and rental support, and parked vehicle care.",
    tasks: [
      {
        slug: "property-inspection",
        name: "Property inspection",
        summary: "A detailed inspection of a property, with a report.",
        intro:
          "A detailed inspection of a house, apartment or land, before you buy, rent or after a tenant leaves, with a written report and photos.",
        includes: ["Room-by-room inspection", "Photos and short video", "Written report", "Priced by property size"],
        priceType: "fixed",
        price: 17000,
      },
      {
        slug: "construction-monitoring",
        name: "Construction monitoring",
        summary: "Regular site visits with progress photos.",
        intro:
          "Building or renovating from abroad? An agent visits the site on a regular schedule, checks progress and quality, and sends you photos and notes.",
        includes: ["Scheduled site visits", "Progress photos and notes", "Checks against your plan", "Flags issues early"],
        priceType: "contract",
        price: 9500,
      },
      {
        slug: "airbnb-management",
        name: "Airbnb management",
        summary: "Guest handovers, cleaning and check-ins for short lets.",
        intro: "Help running a short-let property: guest check-ins, key handovers, cleaning between stays and small fixes.",
        includes: ["Guest check-in and check-out", "Cleaning between stays", "Restocking essentials", "Issue reports"],
        priceType: "quote",
      },
      {
        slug: "rental-support",
        name: "Rental support",
        summary: "Tenant issues, rent and repairs follow-up.",
        intro: "Help with a rented-out property: meeting tenants, following up on rent and repairs, and checking the property.",
        includes: ["Tenant meetings and handovers", "Rent and repair follow-up", "Property checks", "Updates to you"],
        priceType: "quote",
      },
      {
        slug: "parked-vehicle-care",
        name: "Parked vehicle care",
        summary: "Start, clean and check a vehicle left unused.",
        intro: "Keep a parked car or bike in good shape while you're away: regular start-ups, cleaning and checks.",
        includes: ["Engine start and short run", "Battery and tyre check", "Clean inside and out", "Photo after each visit"],
        priceType: "contract",
        price: 3800,
      },
    ],
  },
  {
    slug: "run-an-errand",
    name: "Run an errand",
    description:
      "Errands in Sri Lanka done for you: buy and deliver, market bulk-buys, multi-stop shopping runs, and buying items to send abroad, with receipts.",
    tasks: [
      {
        slug: "buy-and-deliver",
        name: "Buy & deliver",
        summary: "Shop from your list and deliver.",
        intro:
          "An agent buys what's on your list, such as groceries, medicine or gifts, and delivers it. You set a spending cap and see every receipt.",
        includes: ["Shopping from your list", "Delivery to the door", "Receipts uploaded", "Unused money refunded"],
        priceType: "errand",
        price: 10000,
      },
      {
        slug: "market-bulk-buy",
        name: "Market bulk-buy",
        summary: "For example 20 kg of fish from Negombo market for a party.",
        intro: "Bulk shopping at a market, from your list, for a party or event, and delivered where you need it.",
        includes: ["Buying from your list", "Quality check", "Delivery", "Receipts uploaded"],
        priceType: "errand",
        price: 11500,
      },
      {
        slug: "shopping-run",
        name: "Shopping run",
        summary: "Several stops in one trip.",
        intro: "Several purchases in one trip, such as drinks, groceries and a pharmacy stop, delivered together.",
        includes: ["Up to several shops in one trip", "Delivery", "Receipts uploaded", "Unused money refunded"],
        priceType: "errand",
        price: 10500,
      },
      {
        slug: "buy-and-send-abroad",
        name: "Buy & send abroad",
        summary: "Buy items locally and ship them overseas.",
        intro: "Missing something from home? An agent buys it in Sri Lanka, packs it and ships it to you abroad.",
        includes: ["Buying the items", "Careful packing", "Shipping arranged", "Receipts and tracking"],
        priceType: "errand",
        price: 11500,
        priceNote: "+ items and shipping",
      },
    ],
  },
  {
    slug: "handle-paperwork",
    name: "Handle paperwork",
    description:
      "Paperwork in Sri Lanka handled for you: document collection, Land Registry searches, notary and translation, and utility bill follow-ups.",
    tasks: [
      {
        slug: "document-collection",
        name: "Document collection",
        summary: "One collection and delivery of documents.",
        intro: "An agent collects documents from an office, bank or family member and delivers them where they need to go.",
        includes: ["Collection and delivery", "Photo of documents on request", "Signed handover", "Travel add-on for longer trips"],
        priceType: "fixed",
        price: 9000,
      },
      {
        slug: "land-registry-search",
        name: "Land Registry search",
        summary: "Search land records and report back.",
        intro: "An agent visits the Land Registry, searches the records you need and sends you copies and a short report.",
        includes: ["Visit to the Land Registry", "Record search", "Copies sent to you", "Official fees passed on at cost"],
        priceType: "fixed",
        price: 13500,
        priceNote: "+ official fees",
      },
      {
        slug: "notary-and-translation",
        name: "Notary & translation",
        summary: "Notarised or translated documents.",
        intro: "We arrange a notary or sworn translator, handle the paperwork and get the documents back to you.",
        includes: ["Finding a notary or translator", "Delivering and collecting documents", "Partner prices shown upfront", "Scans sent to you"],
        priceType: "quote",
      },
      {
        slug: "utility-follow-up",
        name: "Utility follow-up",
        summary: "Chase bills, connections and complaints.",
        intro: "An agent visits or calls utility offices to pay bills, chase connections or follow up on complaints.",
        includes: ["Office visit or calls", "Bill payment (at cost)", "Follow-up until resolved", "Update to you"],
        priceType: "fixed",
        price: 7500,
      },
    ],
  },
  {
    slug: "get-around",
    name: "Get around",
    description:
      "Transport help in Sri Lanka: airport pickups and drops, a trusted driver for the day, and certified local guides.",
    tasks: [
      {
        slug: "airport-pickup-and-drop",
        name: "Airport pickup / drop",
        summary: "Meet at arrivals or drop for a flight.",
        intro: "A trusted driver meets your family or guests at the airport, or drops them for a flight, priced by zone.",
        includes: ["Meet and greet at arrivals", "Help with luggage", "Flight tracking", "Priced by zone"],
        priceType: "fixed",
        price: 13500,
      },
      {
        slug: "driver-for-the-day",
        name: "Driver for the day",
        summary: "A trusted driver, paid by the hour.",
        intro: "A trusted driver for appointments, family visits or a day out, paid by the hour.",
        includes: ["Vetted, experienced driver", "Your vehicle or theirs", "Flexible stops", "Pay for actual time"],
        priceType: "hourly",
        price: 3000,
      },
      {
        slug: "local-guide",
        name: "Local guide",
        summary: "Certified guide for treks and village trips.",
        intro: "A certified local guide for treks, jungle walks or village visits, for visitors and locals alike.",
        includes: ["Certified, local guide", "Route planning", "Day or half-day", "Languages on request"],
        priceType: "hourly",
        price: 3800,
      },
    ],
  },
  {
    slug: "something-else",
    name: "Something else",
    tileText: "Not listed? Tell us what you need and agents send prices.",
    description:
      "Need help with something not listed? Tell us what you need in Sri Lanka and vetted local agents send you prices.",
    tasks: [
      {
        slug: "custom-request",
        name: "Custom request",
        summary: "Tell us what you need; agents send prices.",
        intro:
          "If it's legal, safe and local, we can probably help. Describe what you need, and vetted agents or partners send you a price.",
        includes: ["Describe the job in your words", "Quotes from up to 3 agents", "You choose", "Proof when it's done"],
        priceType: "quote",
      },
    ],
  },
];

/** Urgent help sits behind the full-width banner, not a tile. */
export const urgentGroup: Group = {
  slug: "urgent-help",
  name: "Urgent help now",
  tileText: "Not answering the phone · family emergency · funeral",
  description:
    "Urgent help in Sri Lanka when you can't be there: a fast wellbeing check when someone isn't answering, help in a family emergency, and funeral coordination.",
  tasks: [
    {
      slug: "urgent-wellbeing-check",
      name: "Urgent wellbeing check",
      summary: "Someone isn't answering the phone? The nearest agent visits fast.",
      intro:
        "When a parent or relative unexpectedly isn't answering, the nearest available agent goes to check on them as soon as possible and calls you from there.",
      includes: ["Nearest available agent", "Call to you from the door", "Help to contact a doctor or neighbour", "Urgency fee shown upfront"],
      priceType: "fixed",
      price: 15000,
      priceNote: "+ urgency fee",
    },
    {
      slug: "family-emergency-coordination",
      name: "Family emergency",
      summary: "An agent acts for you until you can get there.",
      intro:
        "In an emergency, an agent acts on your family's behalf: going to the hospital, dealing with staff, buying essentials and keeping you updated until you or family arrive.",
      includes: ["Fast response", "On-the-ground coordination", "Essentials bought (item budget)", "Constant updates to you"],
      priceType: "hourly",
      price: 3000,
    },
    {
      slug: "funeral-coordination",
      name: "Funeral coordination",
      summary: "Arrangements handled on your family's behalf.",
      intro:
        "At a difficult time, an experienced agent helps handle funeral arrangements on your family's behalf, with clear prices and a cap you set.",
      includes: ["Coordination with funeral services", "Practical arrangements", "Price cap you set", "Receipts for every cost"],
      priceType: "quote",
    },
  ],
};

export const allGroups: Group[] = [...groups, urgentGroup];

export function findGroup(slug: string) {
  return allGroups.find((g) => g.slug === slug);
}

export function findTask(groupSlug: string, taskSlug: string) {
  return findGroup(groupSlug)?.tasks.find((t) => t.slug === taskSlug);
}

export function allTasks() {
  return allGroups.flatMap((g) => g.tasks.map((t) => ({ group: g, task: t })));
}
