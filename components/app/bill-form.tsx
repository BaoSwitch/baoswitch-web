"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Panel, SplitBody, Notice, DetailRow, PageHeader } from "@/components/app/ui";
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

type Customer = { name: string; address?: string; current_package?: string };
type MeterType = "prepaid" | "postpaid";

const orderPoll: PollFn<Order> = (o) => (o && o.status !== "SUCCESSFUL" && o.status !== "FAILED" ? 5000 : 0);
const digits = (s: string) => s.replace(/[\s-]/g, "");

/**
 * Pay for cable TV or electricity.
 *
 * The person must see the name on the smart card or meter before they can pay:
 * the check is tied to the exact provider, number and meter type, so changing
 * any of them asks for a new check. As with airtime, one order keeps one
 * Idempotency-Key, so a dropped connection can never charge twice.
 */
export function BillForm({ kind }: { kind: Extract<ServiceType, "CABLE" | "ELECTRICITY"> }) {
  const isCable = kind === "CABLE";
  const { user } = useMe();
  const router = useRouter();
  const services = useApi<{ services: CatalogService[] }>("/catalog/services");
  const providers = useMemo(
    () => services.data?.services.find((s) => s.code === kind)?.providers ?? [],
    [services.data, kind],
  );

  const [chosenProvider, setProviderId] = useState("");
  const [meterType, setMeterType] = useState<MeterType>("prepaid");
  const [productId, setProductId] = useState("");
  const [number, setNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [customer, setCustomer] = useState<{ for: string; info: Customer } | null>(null);
  const [confirm, setConfirm] = useState<{ code: string; message: string } | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const key = useRef<string | null>(null);

  const providerId = chosenProvider || providers[0]?.id || "";
  const products = useApi<{ products: Product[] }>(providerId ? `/catalog/providers/${providerId}/products` : "/catalog/services");
  const items = providerId ? (products.data?.products ?? []) : [];
  // Electricity: the product is the disco's "Prepaid" or "Postpaid" line.
  const product = isCable
    ? items.find((p) => p.id === productId)
    : items.find((p) => p.name.trim().toLowerCase().startsWith(meterType));

  const cleaned = digits(number);
  const numberOk = isCable ? /^\d{8,12}$/.test(cleaned) : /^\d{6,13}$/.test(cleaned);
  const checkId = `${providerId}|${cleaned}|${isCable ? "" : meterType}`;
  const verified = customer?.for === checkId ? customer.info : null;

  const amountKobo = Math.round(Number(amount) * 100);
  const minKobo = product?.min_kobo ?? 0;
  const maxKobo = product?.max_kobo ?? 0;
  const validAmount =
    Number.isInteger(Number(amount)) && amountKobo > 0 && amountKobo >= minKobo && (maxKobo === 0 || amountKobo <= maxKobo);
  const ready =
    !!providerId && numberOk && !!verified && !!product && /^\d{4}$/.test(pin) && (isCable ? true : validAmount);
  const total = isCable ? product?.price_kobo : validAmount ? amountKobo : undefined;

  function reset() {
    key.current = null;
    setConfirm(null);
    setError(null);
  }

  async function check() {
    setChecking(true);
    setCheckError(null);
    try {
      const res = await fetch("/api/v1/catalog/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider_id: providerId,
          number: cleaned,
          ...(isCable ? {} : { meter_type: meterType }),
        }),
      });
      if (res.status === 401) {
        router.replace("/login?e=SESSION_EXPIRED");
        return;
      }
      if (!res.ok) {
        setCustomer(null);
        setCheckError((await readError(res)).message ?? "We could not check that number.");
        return;
      }
      const body = (await res.json()) as { customer?: Customer };
      if (!body.customer?.name) {
        setCustomer(null);
        setCheckError("We could not find a customer for that number. Check it and try again.");
        return;
      }
      setCustomer({ for: checkId, info: body.customer });
    } catch {
      setCheckError("We could not reach the checker. Try again.");
    } finally {
      setChecking(false);
    }
  }

  async function place(extra: Record<string, boolean> = {}) {
    if (!product) return;
    setBusy(true);
    setError(null);
    if (!key.current) key.current = crypto.randomUUID();
    const body = {
      recipient: cleaned,
      pin,
      product_id: product.id,
      ...(isCable ? {} : { amount_kobo: amountKobo }),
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
      if (res.status === 409 && err.code === "DUPLICATE_ORDER") {
        key.current = null; // a confirmed resend is a new order
        setConfirm({ code: err.code, message: err.message ?? "Please confirm." });
      } else {
        key.current = null;
        setError(err.message ?? "Something went wrong.");
      }
    } catch {
      // No answer at all: keep the key so pressing again cannot pay twice.
      setError("We could not confirm that went through. Check your history before trying again, or press the button again to safely retry.");
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (ready && !busy) void place();
  }

  if (order) return <BillResult first={order} kind={kind} onAgain={() => { setOrder(null); setCustomer(null); setNumber(""); reset(); }} />;

  const title = isCable ? "Cable TV" : "Electricity";
  const providerName = providers.find((p) => p.id === providerId)?.name ?? "-";

  return (
    <>
      <PageHeader back="Pay bills" backHref="/app/pay" title={title} />
      <SplitBody
        rail={
          <>
            <WalletRail />
            <Panel title="Summary">
              <dl>
                <DetailRow label={isCable ? "Provider" : "Company"} value={providerName} />
                {isCable ? <DetailRow label="Package" value={product?.name ?? "-"} /> : <DetailRow label="Meter" value={meterType === "prepaid" ? "Prepaid" : "Postpaid"} />}
                {verified ? <DetailRow label="Name" value={verified.name} /> : null}
                <DetailRow label="Total" value={total ? naira(total) : "-"} strong />
              </dl>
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

        <Panel title={isCable ? "Subscription details" : "Meter details"}>
          {services.error ? <Notice tone="error">{services.error}</Notice> : null}
          <form className="flex flex-col gap-5" onSubmit={submit} onChange={reset}>
            <div className="flex flex-col gap-2.5">
              <label htmlFor="provider" className="text-[15px] font-medium text-primary-text">
                {isCable ? "Provider" : "Electricity company"}
              </label>
              <select
                id="provider"
                value={providerId}
                onChange={(e) => { setProviderId(e.target.value); setProductId(""); }}
                disabled={providers.length === 0}
                className="h-14 w-full rounded-[var(--radius-field)] border border-primary/60 bg-surface px-5 text-[15px] text-ink transition-colors hover:border-primary focus-visible:border-primary disabled:opacity-60"
              >
                {providers.length === 0 ? <option value="">{services.loading ? "Loading…" : "None available right now"}</option> : null}
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {!isCable ? (
              <fieldset className="rounded-[var(--radius-field)] border border-line p-4">
                <legend className="px-1 text-[13px] font-medium text-muted">Meter type</legend>
                <div className="mt-1 flex flex-wrap gap-x-6 gap-y-2">
                  {(["prepaid", "postpaid"] as const).map((t) => (
                    <label key={t} className="inline-flex cursor-pointer items-center gap-2 text-[15px] text-ink">
                      <input
                        type="radio"
                        name="meter-type"
                        checked={meterType === t}
                        onChange={() => setMeterType(t)}
                        className="size-4 accent-[var(--bs-primary)]"
                      />
                      {t === "prepaid" ? "Prepaid" : "Postpaid"}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}

            <Field
              label={isCable ? "Smart card / IUC number" : "Meter number"}
              name="number"
              inputMode="numeric"
              autoComplete="off"
              value={number}
              onChange={(e) => setNumber(e.target.value.replace(/[^\d\s-]/g, ""))}
              hint={isCable ? "The number on your decoder or smart card." : "The number on your meter or your last receipt."}
              action={
                <Button type="button" size="md" variant="ghost" className="border-line2" disabled={!numberOk || !providerId || checking} onClick={() => void check()}>
                  {checking ? "Checking…" : verified ? "Checked" : "Check name"}
                </Button>
              }
            />
            {checkError ? <Notice tone="error">{checkError}</Notice> : null}
            {verified ? (
              <Notice tone="info" title={verified.name}>
                {[verified.address, verified.current_package ? `Current package: ${verified.current_package}` : null].filter(Boolean).join(" · ") ||
                  "Make sure this is the right person before you pay: we cannot take it back."}
              </Notice>
            ) : null}

            {isCable ? (
              <div className="flex flex-col gap-2.5">
                <label htmlFor="package" className="text-[15px] font-medium text-primary-text">Package</label>
                <select
                  id="package"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  disabled={products.loading || items.length === 0}
                  className="h-14 w-full rounded-[var(--radius-field)] border border-primary/60 bg-surface px-5 text-[15px] text-ink transition-colors hover:border-primary focus-visible:border-primary disabled:opacity-60"
                >
                  <option value="" disabled>
                    {products.loading ? "Loading packages…" : items.length === 0 ? "No packages available yet" : "Choose a package"}
                  </option>
                  {items.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                      {p.validity ? ` (${p.validity})` : ""}
                      {p.price_kobo ? ` - ${naira(p.price_kobo)}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <Field
                label="Amount (₦)"
                name="amount"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
                hint={
                  product
                    ? `Whole naira, from ${naira(minKobo)}${maxKobo ? ` to ${naira(maxKobo)}` : ""}.`
                    : products.loading ? "Loading…" : `${meterType === "prepaid" ? "Prepaid" : "Postpaid"} is not available for this company yet.`
                }
              />
            )}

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
              <Notice tone="warning" title="Same payment just now">
                {confirm.message}
                <div className="mt-3">
                  <Button type="button" size="md" disabled={busy} onClick={() => void place({ confirm_duplicate: true })}>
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

function BillResult({ first, kind, onAgain }: { first: Order; kind: ServiceType; onAgain: () => void }) {
  const { data } = useApi<Order>(`/orders/${first.id}`, orderPoll);
  const o = data ?? first;
  const done = o.status === "SUCCESSFUL";
  const failed = o.status === "FAILED";
  const Icon = done ? CheckCircle2 : failed ? XCircle : Clock;
  const isCable = kind === "CABLE";
  return (
    <>
      <PageHeader back="Pay bills" backHref="/app/pay" title={isCable ? "Cable TV payment" : "Electricity payment"} />
      <div className="flex max-w-2xl flex-col gap-5">
        <Panel>
          <div className="flex items-start gap-4">
            <Icon aria-hidden className={`size-8 shrink-0 ${done ? "text-success" : failed ? "text-error" : "text-warning"}`} />
            <div>
              <h2 className="text-lg font-semibold text-primary-text">
                {done ? "Paid" : failed ? "It did not go through" : o.status === "UNDER_REVIEW" ? "We are checking this one" : "On its way"}
              </h2>
              <p className="mt-1 text-[14px] text-muted">
                {done
                  ? isCable
                    ? `Your subscription for ${o.recipient} is paid. It can take a few minutes to show on the decoder.`
                    : `${naira(o.face_value_kobo)} for meter ${o.recipient} is paid.`
                  : failed
                    ? `${o.failure_message ?? "The provider could not complete it."} Any money taken is back in your wallet.`
                    : o.status === "UNDER_REVIEW"
                      ? "It is taking longer than usual. Please do not pay again: we will confirm it either way, and refund you if it did not go through."
                      : "This page updates by itself. Please do not pay again while it is in progress."}
              </p>
            </div>
          </div>
          {done && o.token ? (
            <div className="mt-5 rounded-[var(--radius-field)] border border-primary/30 bg-primary-soft p-4">
              <p className="text-[13px] font-medium text-muted">Your electricity token</p>
              <p className="mt-1 break-all font-mono text-[20px] font-semibold tracking-wider text-primary-text">{o.token}</p>
              <p className="mt-2 text-[13px] text-muted">Enter it on your meter. It stays on this payment&rsquo;s page in your history.</p>
            </div>
          ) : null}
          <dl className="mt-5 divide-y divide-line">
            <DetailRow label="Reference" value={o.reference} />
            <DetailRow label={isCable ? "Smart card" : "Meter"} value={o.recipient} />
            <DetailRow label="Charged" value={naira(o.amount_kobo)} strong />
          </dl>
        </Panel>
        <div className="flex flex-wrap gap-3">
          <Button type="button" size="md" onClick={onAgain}>
            Pay another
          </Button>
          <ButtonLink href="/app/transactions" variant="ghost" size="md" className="border-line2">
            View history
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
