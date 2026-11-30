import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Exam pins" };

export default function Page() {
  return <ComingSoon title="Exam pins" back="Pay bills" backHref="/app/pay">Exam pins are not available yet.</ComingSoon>;
}
