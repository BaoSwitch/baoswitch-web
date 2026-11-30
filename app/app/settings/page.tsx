import type { Metadata } from "next";
import { PageHeader } from "@/components/app/ui";
import { ProfileSettings } from "@/components/app/profile-settings";

export const metadata: Metadata = { title: "Account settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader back="Overview" backHref="/app" title="Account settings" lead="Your details and your transaction PIN." />
      <ProfileSettings />
    </>
  );
}
