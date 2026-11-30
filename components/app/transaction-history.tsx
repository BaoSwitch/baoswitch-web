"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Panel } from "@/components/app/ui";
import { TransactionTable } from "@/components/app/transaction-table";
import { Button } from "@/components/ui/button";
import { useApi, type Transaction } from "@/lib/use-api";

type Page = { items: Transaction[]; next_cursor?: string };

/** Full history, newest first. The first page comes from the hook; "Load more"
 *  appends further pages by cursor. */
export function TransactionHistory() {
  const router = useRouter();
  const first = useApi<Page>("/transactions?limit=20");
  const [more, setMore] = useState<Transaction[]>([]);
  const [cursor, setCursor] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = cursor === undefined ? first.data?.next_cursor : cursor;
  const rows = [...(first.data?.items ?? []), ...more];

  async function loadMore() {
    if (!next) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/transactions?limit=20&cursor=${encodeURIComponent(next)}`, { cache: "no-store" });
      if (res.status === 401) return router.replace("/login?e=SESSION_EXPIRED");
      const body = (await res.json().catch(() => null)) as (Page & { message?: string }) | null;
      if (!res.ok || !body) throw new Error(body?.message ?? "Could not load more.");
      setMore((m) => [...m, ...(body.items ?? [])]);
      setCursor(body.next_cursor || null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const err = first.error ?? error;
  return (
    <Panel title="Your payment activity">
      {err ? <p className="text-[14px] text-error">{err}</p> : null}
      {first.loading ? <p className="text-[14px] text-muted">Loading…</p> : null}
      {!err && !first.loading && rows.length === 0 ? <p className="text-[14px] text-muted">No transactions yet.</p> : null}
      {rows.length > 0 ? <TransactionTable rows={rows} /> : null}
      {next ? (
        <div className="mt-4">
          <Button type="button" variant="outline" size="md" disabled={busy} onClick={loadMore}>
            {busy ? "Loading…" : "Load more"}
          </Button>
        </div>
      ) : null}
    </Panel>
  );
}
