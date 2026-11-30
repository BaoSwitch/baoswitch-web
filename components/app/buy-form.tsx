"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Panel, SplitBody, Notice, RailLink, DetailRow, PageHeader } from "@/components/app/ui";
import { WalletRail } from "@/components/app/wallet-rail";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, PasswordField } from "@/components/ui/field";
import { readError } from "@/lib/errors";
import {
  naira,
  useApi,
  useMe,
  type CatalogService,
  type Order,
  type PollFn,
  type Product,
  type ServiceType,
} from "@/lib/use-api";

const PRESETS = [100, 200, 500, 1000, 2000];
const orderPoll: PollFn<Order> = (o) => (o && o.status !== "SUCCESSFUL" && o.status !== "FAILED" ? 5000 : 0);

/**
 * Buy airtime or a data plan.
 *
 * One order, one key: the same Idempotency-Key is reused for any retry of the
 * same order, so a dropped connection can never charge twice. A new key is made
 * only when the person changes something or confirms a warning.
 */
export function BuyForm({ kind }: { kind: Extract<ServiceType, "AIRTIME" | "DATA"> }) {
  const isData = kind === "DATA";
  const { user } = useMe();
  const router = useRouter();
  const services = useApi<{ services: CatalogService[] }>("/catalog/services");
  const providers = useMemo(
    () => services.data?.services.find((s) => s.code === kind)?.providers ?? [],
    [services.data, kind],
  );

  const [chosenProvider, setProviderId] = useState("");
  const [productId, setProductId] = useState("");
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ code: string; message: string } | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const key = useRef<string | null>(null);

  const providerId = chosenProvider || providers[0]?.id || "";
  const products = useApi<{ products: Product[] }>(isData && providerId ? `/catalog/providers/${providerId}/products` : "/catalog/services");
  const plans = isData && providerId ? (products.data?.products ?? []) : [];
  const product = plans.find((p) => p.id === productId);

  const amountKobo = Math.round(Number(amount) * 100);
  const validAmount = Number.isFinite(amountKobo) && amountKobo >= 5000 && amountKobo <= 5_000_000 && Number.isInteger(Number(amount));
  const validPhone = /^(\+?234|0)\d{10}$/.test(recipient.replace(/[\s-]/g, "")) || /^0\d{10}$/.test(recipient);
  const ready = providerId && validPhone && /^\d{4}$/.test(pin) && (isData ? !!productId : validAmount);

  function reset() {
    key.current = null;
    setConfirm(null);
    setError(null);
  }

  async function place(extra: Record<string, boolean> = {}) {
    setBusy(true);
    setError(null);
    if (!key.current) key.current = crypto.randomUUID();
    const body = {
      recipient: recipient.replace(/[\s-]/g, ""),
      pin,
      ...(isData ? { product_id: productId } : { provider_id: providerId, amount_kobo: amountKobo }),
      ...extra,
    };
    try {
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": key.current },
        body: JSON.stringify(body),
      });
      if (res.status === 401) {
        router.replace("/login?e=SESSION_EXPIRED");
        return;
      }
      if (res.ok) {
        setOrder((await res.json()) as Order);
        setPin("");
        return;
      }
      const err = await readError(res);
      if (res.status === 409 && (err.code === "DUPLICATE_ORDER" || err.code === "NETWORK_MISMATCH")) {
        key.current = null; // a confirmed resend is a new order
        setConfirm({ code: err.code, message: err.message ?? "Please confirm." });
      } else {
        // The server answered, so this attempt is finished. A retry is a new one.
        key.current = null;
        setError(err.message ?? "Something went wrong.");
      }
    } catch {
      // No answer at all: keep the key so pressing again cannot buy twice.
      setError("We could not confirm that went through. Check your history before trying again, or press the button again to safely retry.");
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (ready && !busy) void place();
  }

  if (order) return <OrderResult first={order} kind={kind} onAgain={() => { setOrder(null); reset(); }} />;

  const title = isData ? "Buy data" : "Buy airtime";
  const total = isData ? product?.price_kobo : validAmount ? amountKobo : undefined;

  return (
    <>
      <PageHeader back="Pay bills" backHref="/app/pay" title={title} />
      <SplitBody
        rail={
          <>
            <WalletRail />
            <Panel title="Summary">
              <dl>
                <DetailRow label="Network" value={providers.find((p) => p.id === providerId)?.name ?? "-"} />
                {isData ? <DetailRow label="Plan" value={product?.name ?? "-"} /> : null}
                <DetailRow label="Total" value={total ? naira(total) : "-"} strong />
              </dl>
            </Panel>
            <Panel title={isData ? "Need airtime instead?" : "Need data instead?"}>
              <RailLink href={isData ? "/app/pay/airtime" : "/app/pay/data"}>
                {isData ? "Buy airtime" : "Browse data bundles"}
              </RailLink>
            </Panel>
          </>
        }
      >
        {user && user.pin_set === false ? (
          <Notice tone="warning" title="Set your transaction PIN first">
            You need a 4-digit PIN to pay.{" "}
            <Link href="/app/settings" className="font-semibold underline">
              Set my PIN
            </Link>
          </Notice>
        ) : null}

        <Panel title={isData ? "Data details" : "Airtime details"}>
          {services.error ? <Notice tone="error">{services.error}</Notice> : null}
          <form className="flex flex-col gap-5" onSubmit={submit} onChange={reset}>
            <fieldset className="rounded-[var(--radius-field)] border border-line p-4">
              <legend className="px-1 text-[13px] font-medium text-muted">Network</legend>
              <div className="mt-1 flex flex-wrap gap-x-6 gap-y-2">
                {providers.map((p) => (
                  <label key={p.id} className="inline-flex cursor-pointer items-center gap-2 text-[15px] text-ink">
                    <input
                      type="radio"
                      name="network"
                      checked={providerId === p.id}
                      onChange={() => { setProviderId(p.id); setProductId(""); }}
                      className="size-4 accent-[var(--bs-primary)]"
                    />
                    {p.name}
                  </label>
                ))}
                {!services.loading && providers.length === 0 ? (
                  <span className="text-[14px] text-muted">None available right now.</span>
                ) : null}
              </div>
            </fieldset>

            {isData ? (
              <fieldset className="rounded-[var(--radius-field)] border border-line p-4">
                <legend className="px-1 text-[13px] font-medium text-muted">Plan</legend>
                <div className="mt-1 flex flex-col gap-2">
                  {plans.map((p) => (
                    <label key={p.id} className="flex cursor-pointer items-center gap-4 rounded-[var(--radius-field)] border border-line p-3 hover:border-line2 has-checked:border-primary has-checked:bg-primary-soft">
                      <input type="radio" name="plan" checked={productId === p.id} onChange={() => setProductId(p.id)} className="size-4 accent-[var(--bs-primary)]" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-primary-text">{p.name}</span>
                        {p.validity ? <span className="block text-[13px] text-muted">{p.validity}</span> : null}
                      </span>
                      <span className="num font-semibold text-ink">{p.price_kobo ? naira(p.price_kobo) : ""}</span>
                    </label>
                  ))}
                  {products.loading ? <span className="text-[14px] text-muted">Loading plans…</span> : null}
                  {!products.loading && plans.length === 0 ? (
                    <span className="text-[14px] text-muted">No plans available for this network yet.</span>
                  ) : null}
                </div>
              </fieldset>
            ) : (
              <>
                <fieldset className="rounded-[var(--radius-field)] border border-line p-4">
                  <legend className="px-1 text-[13px] font-medium text-muted">Amount</legend>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {PRESETS.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setAmount(String(a))}
                        aria-pressed={amount === String(a)}
                        className="rounded-full border border-line px-4 py-2 text-[14px] text-ink hover:border-line2 aria-pressed:border-primary aria-pressed:bg-primary-soft"
                      >
                        {naira(a * 100)}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <Field
                  label="Amount (₦)"
                  name="amount"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
                  hint="Whole naira, from ₦50 to ₦50,000."
                />
              </>
            )}

            <Field
              label="Phone number"
              name="recipient"
              inputMode="tel"
              autoComplete="off"
              placeholder="08012345678"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              hint="The number that gets it. Check it twice: we cannot take it back."
            />
            <PasswordField
              label="Transaction PIN"
              name="pin"
              inputMode="numeric"
              maxLength={4}
              autoComplete="off"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              className="max-w-[16rem]"
            />

            {confirm ? (
              <Notice tone="warning" title={confirm.code === "DUPLICATE_ORDER" ? "Same purchase just now" : "Network does not match"}>
                {confirm.message}
                <div className="mt-3">
                  <Button
                    type="button"
                    size="md"
                    disabled={busy}
                    onClick={() => void place(confirm.code === "DUPLICATE_ORDER" ? { confirm_duplicate: true } : { confirm_network_mismatch: true })}
                  >
                    Yes, continue
                  </Button>
                </div>
              </Notice>
            ) : null}
            {error ? <Notice tone="error">{error}</Notice> : null}

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" size="md" disabled={!ready || busy || user?.pin_set === false}>
                {busy ? "Working…" : total ? `Pay ${naira(total)}` : "Pay"}
              </Button>
              <ButtonLink href="/app/pay" variant="ghost" size="md" className="border-line2">
                Cancel
              </ButtonLink>
            </div>
          </form>
        </Panel>
      </SplitBody>
    </>
  );
}

function OrderResult({ first, kind, onAgain }: { first: Order; kind: string; onAgain: () => void }) {
  const { data } = useApi<Order>(`/orders/${first.id}`, orderPoll);
  const o = data ?? first;
  const done = o.status === "SUCCESSFUL";
  const failed = o.status === "FAILED";
  const Icon = done ? CheckCircle2 : failed ? XCircle : Clock;
  return (
    <>
      <PageHeader back="Pay bills" backHref="/app/pay" title={kind === "DATA" ? "Data purchase" : "Airtime purchase"} />
      <div className="flex max-w-2xl flex-col gap-5">
        <Panel>
          <div className="flex items-start gap-4">
            <Icon aria-hidden className={`size-8 shrink-0 ${done ? "text-success" : failed ? "text-error" : "text-warning"}`} />
            <div>
              <h2 className="text-lg font-semibold text-primary-text">
                {done ? "Sent" : failed ? "It did not go through" : o.status === "UNDER_REVIEW" ? "We are checking this one" : "On its way"}
              </h2>
              <p className="mt-1 text-[14px] text-muted">
                {done
                  ? `${naira(o.face_value_kobo)} to ${o.recipient} is done.`
                  : failed
                    ? `${o.failure_message ?? "The network could not complete it."} Any money taken is back in your wallet.`
                    : o.status === "UNDER_REVIEW"
                      ? "It is taking longer than usual. Please do not buy again: we will confirm it either way, and refund you if it did not go through."
                      : "This page updates by itself. Please do not buy again while it is in progress."}
              </p>
            </div>
          </div>
          <dl className="mt-5 divide-y divide-line">
            <DetailRow label="Reference" value={o.reference} />
            <DetailRow label="Recipient" value={o.recipient} />
            <DetailRow label="Charged" value={naira(o.amount_kobo)} strong />
          </dl>
        </Panel>
        <div className="flex flex-wrap gap-3">
          <Button type="button" size="md" onClick={onAgain}>
            Buy again
          </Button>
          <ButtonLink href="/app/transactions" variant="ghost" size="md" className="border-line2">
            View history
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
