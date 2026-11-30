import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return <ComingSoon title="Notifications">In-app notifications are not available yet. Your transaction history shows every payment.</ComingSoon>;
}
