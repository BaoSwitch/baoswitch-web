"use client";

import { Panel, SplitBody, Notice, DetailRow, RailLink, PageHeader } from "@/components/app/ui";
import { StatusPill } from "@/components/ui/status";
import { ButtonLink } from "@/components/ui/button";
import { lagosTime, naira, pillStatus, txTitle, useApi, type Order, type PollFn, type Transaction } from "@/lib/use-api";

const poll: PollFn<Transaction> = (t) => (t && pillStatus(t.status) === "pending" ? 8000 : 0);

/** One transaction, with whatever state it is in. Pending ones refresh themselves. */
export function TransactionDetail({ id }: { id: string }) {
  const { data: t, error, loading } = useApi<Transaction>(`/transactions/${encodeURIComponent(id)}`, poll);

  return (
    <>
      <PageHeader back="Transactions" backHref="/app/transactions" title={t ? txTitle(t) : "Transaction"} />
      {error ? (
        <Notice tone="error" title="Could not load this transaction">
          {error}
        </Notice>
      ) : loading || !t ? (
        <p className="text-[14px] text-muted">Loading…</p>
      ) : (
        <SplitBody
          rail={
            <>
              {pillStatus(t.status) === "pending" ? (
                <Notice tone="warning" title="Still in progress">
                  {t.kind === "top_up"
                    ? "We are waiting for the bank to confirm this transfer. Your balance updates as soon as it does."
                    : "Your payment is with the network. Do not pay again yet: this page updates by itself, and if it fails your money goes back to your wallet."}
                </Notice>
              ) : null}
              {pillStatus(t.status) === "failed" && t.kind === "purchase" ? (
                <Notice tone="error" title="Not completed">
                  {t.failure_message ?? "This payment did not go through."}{" "}
                  {t.refunded ? "Your money is back in your wallet." : ""}
                </Notice>
              ) : null}
              <Panel title="Need help?">
                <RailLink href="/app/support">Contact support</RailLink>
              </Panel>
            </>
          }
        >
          <Panel
            title={naira(Math.abs(t.amount_kobo))}
            aside={
              <StatusPill
                status={pillStatus(t.status)}
                label={t.status === "UNDER_REVIEW" || t.status === "REVIEW" ? "Being checked" : undefined}
              />
            }
          >
            <dl className="divide-y divide-line">
              <DetailRow label="Reference" value={t.reference} />
              <DetailRow label="Date" value={lagosTime(t.created_at)} />
              {t.completed_at ? <DetailRow label="Completed" value={lagosTime(t.completed_at)} /> : null}
              {t.recipient ? <DetailRow label="Recipient" value={t.recipient} /> : null}
              {t.product_name ? <DetailRow label="Item" value={t.product_name} /> : null}
              {t.face_value_kobo ? <DetailRow label="Value" value={naira(t.face_value_kobo)} /> : null}
              {t.kind === "top_up" && t.charge_kobo ? <DetailRow label="You sent" value={naira(t.charge_kobo)} /> : null}
              {t.fee_kobo > 0 ? <DetailRow label="Fee" value={naira(t.fee_kobo)} /> : null}
              {t.provider_ref ? <DetailRow label="Provider reference" value={t.provider_ref} /> : null}
              <DetailRow label="Total" value={naira(Math.abs(t.amount_kobo))} strong />
            </dl>
          </Panel>
          {t.kind === "purchase" && t.service_type === "ELECTRICITY" && t.status === "SUCCESSFUL" ? <TokenPanel id={t.id} /> : null}
          <div>
            <ButtonLink href="/app/transactions" variant="ghost" size="md" className="border-line2">
              Back to history
            </ButtonLink>
          </div>
        </SplitBody>
      )}
    </>
  );
}

/** The electricity token, read from the order itself: the history list never carries it. */
function TokenPanel({ id }: { id: string }) {
  const { data, error } = useApi<Order>(`/orders/${encodeURIComponent(id)}`);
  if (error) return <Notice tone="error" title="Could not load your token">{error}</Notice>;
  if (!data?.token) return null;
  return (
    <Panel title="Your electricity token">
      <p className="break-all font-mono text-[20px] font-semibold tracking-wider text-primary-text">{data.token}</p>
      <p className="mt-2 text-[13px] text-muted">Enter it on your meter.</p>
    </Panel>
  );
}
