export const PLANS = {
  weekly:    { code: "weekly",    label: "1 Week",                  days: 7,   amountPaise: 2900 },
  monthly:   { code: "monthly",   label: "1 Month",                 days: 30,  amountPaise: 4900 },
  bimonthly: { code: "bimonthly", label: "2 Months",                days: 60,  amountPaise: 8900 },
  yearly:    { code: "yearly",    label: "CAT 2027 Full-Year Pack", days: 365, amountPaise: 39900 },
} as const;

export type PlanCode = keyof typeof PLANS;

export function getPlan(code: unknown) {
  return typeof code === "string" && Object.prototype.hasOwnProperty.call(PLANS, code)
    ? PLANS[code as PlanCode]
    : null;
}