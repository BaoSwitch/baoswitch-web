import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Support" };

export default function Page() {
  return <ComingSoon title="Support" back="Support" backHref="/app/support">Online tickets are not available yet.</ComingSoon>;
}
