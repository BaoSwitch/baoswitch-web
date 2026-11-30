import type { Metadata } from "next";
import { PageHeader, Panel, Notice } from "@/components/app/ui";
import { CONTACT } from "@/lib/site";

export const metadata: Metadata = { title: "Support" };

export default function SupportPage() {
  return (
    <>
      <PageHeader back="Overview" backHref="/app" title="Support" lead="We are here to help." />
      <div className="flex max-w-2xl flex-col gap-5">
        <Panel title="Reach us">
          <dl className="flex flex-col gap-3 text-[15px]">
            <div><dt className="text-[13px] text-muted">Phone</dt><dd className="text-ink">{CONTACT.phone}</dd></div>
            <div><dt className="text-[13px] text-muted">WhatsApp</dt><dd className="text-ink">{CONTACT.whatsapp}</dd></div>
            <div><dt className="text-[13px] text-muted">Email</dt><dd className="text-ink">{CONTACT.email}</dd></div>
          </dl>
        </Panel>
        <Notice title="Payment still pending?">
          Please do not buy again. Open the payment in your transaction history: it updates by itself, and money is
          returned to your wallet if it fails. If it is still pending after an hour, contact us with the reference.
        </Notice>
        <Notice title="Never share your PIN or codes">
          We will never ask for your password, transaction PIN or verification codes.
        </Notice>
      </div>
    </>
  );
}
