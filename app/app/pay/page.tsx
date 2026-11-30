import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight } from "lucide-react";
import { PageHeader, SplitBody, ServiceIcon } from "@/components/app/ui";
import { WalletRail } from "@/components/app/wallet-rail";
import { PAY_SERVICES } from "@/lib/app-data";

export const metadata: Metadata = { title: "Pay bills" };

export default function PayBillsPage() {
  return (
    <>
      <PageHeader back="Overview" backHref="/app" title="What’s on your list?" />
      <SplitBody
        rail={
          <>
            <WalletRail />
            <Link
              href="/app/transactions"
              className="bs-card bs-edge bs-lift flex items-center justify-center gap-2 rounded-[var(--radius-card)] px-5 py-4 text-[14px] font-semibold text-primary-text"
            >
              <ArrowLeftRight aria-hidden className="size-4" />
              View transaction history
            </Link>
          </>
        }
      >
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PAY_SERVICES.map((service) => (
            <li key={service.slug}>
              <Link
                href={`/app/pay/${service.slug}`}
                className="bs-card bs-edge bs-lift group flex h-full flex-col gap-3 rounded-[var(--radius-card)] p-6"
              >
                <span className="bs-raise flex size-11 items-center justify-center rounded-[var(--radius-chip)] bg-primary-soft text-primary-text">
                  <ServiceIcon name={service.icon} className="size-[22px]" />
                </span>
                <span className="bs-raise text-lg font-semibold text-primary-text">{service.title}</span>
                <span className="bs-raise mt-auto inline-flex items-center gap-1 text-[13px] font-semibold text-primary-text">
                  {service.live ? service.cta : "Coming soon"}
                  {service.live ? <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" /> : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </SplitBody>
    </>
  );
}
