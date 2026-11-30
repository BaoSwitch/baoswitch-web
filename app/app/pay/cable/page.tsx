import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Cable TV" };

export default function Page() {
  return <ComingSoon title="Cable TV" back="Pay bills" backHref="/app/pay">Cable TV subscriptions are not available yet. Airtime and data are live.</ComingSoon>;
}
