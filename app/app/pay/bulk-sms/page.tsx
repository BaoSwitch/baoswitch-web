import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Bulk SMS" };

export default function Page() {
  return <ComingSoon title="Bulk SMS" back="Pay bills" backHref="/app/pay">Bulk SMS is not available yet.</ComingSoon>;
}
