import Link from "next/link";
import { ArrowUpRight, LifeBuoy } from "lucide-react";
import { WalletCard } from "@/components/app/wallet-card";
import { RecentTransactions } from "@/components/app/recent-transactions";
import { ServiceIcon } from "@/components/app/ui";
import { Greeting } from "@/components/app/greeting";
import { PAY_SERVICES } from "@/lib/app-data";

/** BAOSWITCH • User dashboard — the Overview screen. */
export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-7">
      <Greeting />

      <div className="grid gap-5">
        <WalletCard />

      </div>

      <section>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-primary-text">What&rsquo;s on your list?</h2>
          <p className="text-[13px] text-muted">Everyday essentials, one tap away.</p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          {PAY_SERVICES.map((service) => (
            <li key={service.slug}>
              <Link
                href={service.live ? `/app/pay/${service.slug}` : "/app/pay"}
                className="bs-card bs-edge bs-lift group flex h-full flex-col gap-2 rounded-[var(--radius-card)] p-5"
              >
                <span className="bs-raise flex items-start justify-between">
                  <span className="flex size-10 items-center justify-center rounded-[var(--radius-chip)] bg-primary-soft text-primary-text">
                    <ServiceIcon name={service.icon} />
                  </span>
                  <ArrowUpRight
                    aria-hidden
                    className="size-4 text-muted transition-colors group-hover:text-primary-text"
                  />
                </span>
                <span className="bs-raise mt-1 font-semibold text-ink">{service.title}</span>
                <span className="bs-raise text-[13px] text-muted">
                  {service.live ? service.tagline : "Coming soon"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <RecentTransactions />

      <ul className="grid gap-5">
        <li>
          <Link
            href="/app/support"
            className="bs-lift group flex h-full flex-col gap-2 rounded-[var(--radius-card)] border border-primary/20 bg-primary-soft p-6"
          >
            <span className="flex items-start justify-between">
              <LifeBuoy aria-hidden className="size-6 text-primary-text" strokeWidth={1.7} />
              <ArrowUpRight aria-hidden className="size-4 text-primary-text" />
            </span>
            <span className="mt-1 font-semibold text-primary-text">We&rsquo;ve got your back.</span>
            <span className="text-[13px] leading-relaxed text-primary-text/90">
              Payment taking longer than expected? Track its status or raise a dispute.
            </span>
          </Link>
        </li>
      </ul>
    </div>
  );
}
