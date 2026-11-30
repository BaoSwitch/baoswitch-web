import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Identity" };

export default function Page() {
  return <ComingSoon title="Identity" back="Account settings" backHref="/app/settings">Identity checks are not needed for airtime and data right now.</ComingSoon>;
}
