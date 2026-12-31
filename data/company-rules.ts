// Tarnfield's company rules. This file only holds the rules, not the checking code.

// What the AI can suggest. A human always makes the final decision.
export type Suggestion = "quote" | "decline" | "refer";

// What happens when a rule matches.
export type RuleOutcome = Suggestion | "ask-broker";

export type RuleId =
  | "required-details"
  | "declined-business"
  | "other-business"
  | "high-total-value"
  | "too-many-claims"
  | "old-building"
  | "accepted-business";

export type CompanyRule = {
  id: RuleId;
  title: string;
  description: string;
  outcome: RuleOutcome;
};

// The values the rules use.
export const acceptedBusinesses = ["printing", "furniture", "hotels", "offices"];
export const declinedBusinesses = ["cold storage", "fireworks"];
export const businessTypes = [...acceptedBusinesses, ...declinedBusinesses, "other"];
export const maxTotalValue = 25_000_000; // US dollars
export const maxClaims = 3;
export const claimsPeriodYears = 5;
export const oldestYearBuilt = 1950;

// Details needed once per request.
export const requiredRequestDetails = [
  "company name",
  "business type",
  "claims history",
  "start date",
] as const;

// Details needed for every building.
export const requiredBuildingDetails = ["address", "value", "year built"] as const;

// If several rules match, the one earliest in this list wins.
// "ask-broker" is first because missing details must be sorted out before anything else.
export const outcomePriority: RuleOutcome[] = [
  "ask-broker",
  "decline",
  "refer",
  "quote",
];

export const companyRules: CompanyRule[] = [
  {
    id: "required-details",
    title: "Required details",
    description:
      "Ask the broker first if any of these are missing: company name, business type, claims history, start date, or the address, value and year built of each building.",
    outcome: "ask-broker",
  },
  {
    id: "declined-business",
    title: "Declined business",
    description: "Decline cold storage and fireworks businesses.",
    outcome: "decline",
  },
  {
    id: "other-business",
    title: "Other business",
    description:
      "Refer any business that is not on the accepted or declined list.",
    outcome: "refer",
  },
  {
    id: "high-total-value",
    title: "High total value",
    description: "Refer if the total value is above $25 million.",
    outcome: "refer",
  },
  {
    id: "too-many-claims",
    title: "Too many claims",
    description: "Refer if there are more than 3 claims in the last 5 years.",
    outcome: "refer",
  },
  {
    id: "old-building",
    title: "Old building",
    description: "Refer if any building was built before 1950.",
    outcome: "refer",
  },
  {
    id: "accepted-business",
    title: "Accepted business",
    description:
      "Printing, furniture, hotels and offices can be quoted if no other rule matches.",
    outcome: "quote",
  },
];
