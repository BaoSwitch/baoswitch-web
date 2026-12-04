import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { StatusPill } from "@/components/ui/status";
import { ServiceIcon } from "@/components/app/ui";
import { lagosTime, naira, pillStatus, txTitle, type Transaction } from "@/lib/use-api";

const icon = (t: Transaction) =>
  t.kind === "top_up"
    ? ("airtime" as const)
    : t.service_type === "DATA"
      ? ("data" as const)
      : t.service_type === "CABLE"
        ? ("cable" as const)
        : t.service_type === "ELECTRICITY"
          ? ("electricity" as const)
          : ("airtime" as const);

/** A real table of transactions: reference as the row header, money right-aligned. */
export function TransactionTable({ rows }: { rows: Transaction[] }) {
  return (
    <div className="bs-raise overflow-x-auto">
      <table className="w-full border-collapse text-left text-[13px]">
        <caption className="sr-only">Transactions</caption>
        <thead>
          <tr className="border-y border-line bg-surface2">
            <th scope="col" className="px-6 py-3 font-semibold tracking-wide text-muted uppercase">What / reference</th>
            <th scope="col" className="px-6 py-3 font-semibold tracking-wide text-muted uppercase">Date &amp; time</th>
            <th scope="col" className="px-6 py-3 text-right font-semibold tracking-wide text-muted uppercase">Amount</th>
            <th scope="col" className="px-6 py-3 font-semibold tracking-wide text-muted uppercase">Status</th>
            <th scope="col" className="px-6 py-3 font-semibold tracking-wide text-muted uppercase">
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((tx) => (
            <tr key={tx.id} className="border-b border-line last:border-0 hover:bg-surface2">
              <th scope="row" className="px-6 py-4 font-normal">
                <span className="flex items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-chip)] bg-primary-soft text-primary-text">
                    <ServiceIcon name={icon(tx)} className="size-[18px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{txTitle(tx)}</span>
                    <span className="num block text-[12px] text-muted">{tx.reference}</span>
                  </span>
                </span>
              </th>
              <td className="px-6 py-4 whitespace-nowrap text-ink">{lagosTime(tx.created_at)}</td>
              <td className="num px-6 py-4 text-right font-semibold whitespace-nowrap text-ink">
                {tx.amount_kobo > 0 ? "+" : ""}
                {naira(tx.amount_kobo)}
              </td>
              <td className="px-6 py-4">
                <StatusPill
                  status={pillStatus(tx.status)}
                  label={tx.status === "UNDER_REVIEW" || tx.status === "REVIEW" ? "Being checked" : undefined}
                />
              </td>
              <td className="px-6 py-4">
                <Link
                  href={`/app/transactions/${encodeURIComponent(tx.id)}`}
                  className="inline-flex items-center gap-1 font-semibold text-primary-text underline-offset-4 hover:underline"
                >
                  Details
                  <ChevronRight aria-hidden className="size-3.5" />
                  <span className="sr-only"> for {tx.reference}</span>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
