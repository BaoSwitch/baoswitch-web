import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Beneficiaries" };

export default function Page() {
  return <ComingSoon title="Beneficiaries" back="Overview" backHref="/app">Saved recipients are not available yet.</ComingSoon>;
}
