import { redirect } from "next/navigation";

// The PIN is set from Account settings, after a verified contact exists.
export default function SetPinPage() {
  redirect("/app/settings");
}
