import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Electricity" };

export default function Page() {
  return <ComingSoon title="Electricity" back="Pay bills" backHref="/app/pay">Electricity payments are not available yet. Airtime and data are live.</ComingSoon>;
}
