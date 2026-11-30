/** The payable services, in the order the Pay bills hub lists them. `live` is
 *  true only where the API can actually fulfil the order. */
export const PAY_SERVICES = [
  { slug: "airtime", live: true, title: "Airtime", tagline: "Top up any network", cta: "Buy airtime", icon: "airtime" as const },
  { slug: "data", live: true, title: "Data Bundles", tagline: "Stay connected", cta: "Buy data", icon: "data" as const },
  { slug: "electricity", live: false, title: "Electricity", tagline: "Power your everyday", cta: "Pay electricity", icon: "electricity" as const },
  { slug: "cable", live: false, title: "Cable TV", tagline: "Keep watching", cta: "Manage subscription", icon: "cable" as const },
  { slug: "exam-pins", live: false, title: "Exam Pins", tagline: "WAEC, NECO & NABTEB", cta: "Buy exam PINs", icon: "exam" as const },
  { slug: "bulk-sms", live: false, title: "Bulk SMS", tagline: "Reach more people", cta: "Compose message", icon: "sms" as const },
];
