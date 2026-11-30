import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Beneficiaries" };

export default function Page() {
  return <ComingSoon title="Beneficiaries">Saved recipients are not available yet. For now, type the number each time.</ComingSoon>;
}
