import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Report a problem" };

export default function Page() {
  return <ComingSoon title="Report a problem" back="Support" backHref="/app/support">Online reports are not available yet. Please call or message us using the details below, with your transaction reference.</ComingSoon>;
}
