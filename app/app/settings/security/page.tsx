import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Security" };

export default function Page() {
  return <ComingSoon title="Security" back="Account settings" backHref="/app/settings">More security options are coming. You can already set or change your transaction PIN in account settings.</ComingSoon>;
}
