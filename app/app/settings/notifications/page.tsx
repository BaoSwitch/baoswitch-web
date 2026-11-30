import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return <ComingSoon title="Notifications" back="Account settings" backHref="/app/settings">Notification settings are not available yet.</ComingSoon>;
}
