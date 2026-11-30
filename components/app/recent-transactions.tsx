"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { TransactionTable } from "@/components/app/transaction-table";
import { useApi, type Transaction } from "@/lib/use-api";

/** The five latest payments and top-ups, from the API. */
export function RecentTransactions() {
  const { data, error, loading } = useApi<{ items: Transaction[] }>("/transactions?limit=5");
  const rows = data?.items ?? [];
  return (
    <section className="bs-card bs-edge overflow-hidden rounded-[var(--radius-card)]">
      <div className="bs-raise flex flex-wrap items-start justify-between gap-3 p-6">
        <div>
          <h2 className="text-lg font-semibold text-primary-text">Recent transactions</h2>
          <p className="mt-1 text-[13px] text-muted">Your latest payments and top-ups.</p>
        </div>
        <Link
          href="/app/transactions"
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-chip)] border border-line px-3.5 py-2 text-[13px] font-medium text-ink transition-colors hover:border-line2"
        >
          <ArrowUpRight aria-hidden className="size-4" />
          View all history
        </Link>
      </div>
      {error ? (
        <p className="px-6 pb-6 text-[14px] text-error">{error}</p>
      ) : loading ? (
        <p className="px-6 pb-6 text-[14px] text-muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="px-6 pb-6 text-[14px] text-muted">
          Nothing yet. Fund your wallet, then buy airtime or data and it will show up here.
        </p>
      ) : (
        <TransactionTable rows={rows} />
      )}
    </section>
  );
}

