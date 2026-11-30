import type { ReactNode } from "react";
import { PageHeader, Notice } from "@/components/app/ui";
import { ButtonLink } from "@/components/ui/button";
import { CONTACT } from "@/lib/site";

/** Shown where a feature is planned but not live yet, so nobody sees a
 *  screen that looks real but does nothing. */
export function ComingSoon({
  title,
  back = "Overview",
  backHref = "/app",
  children,
}: {
  title: string;
  back?: string;
  backHref?: string;
  children?: ReactNode;
}) {
  return (
    <>
      <PageHeader back={back} backHref={backHref} title={title} />
      <div className="flex max-w-2xl flex-col gap-5">
        <Notice title="Coming soon">
          {children ?? "This is not available yet. We will tell you as soon as it is."}
        </Notice>
        <p className="text-[14px] text-muted">
          Need something now? Call {CONTACT.phone} or message us on WhatsApp at {CONTACT.whatsapp}.
        </p>
        <div>
          <ButtonLink href="/app/pay" size="md">
            Buy airtime or data
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
