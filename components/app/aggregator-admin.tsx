"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DetailRow, Notice, Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Field, PasswordField } from "@/components/ui/field";
import { readError } from "@/lib/errors";
import { useApi } from "@/lib/use-api";

type Option = { name: string; label: string; active: boolean; primary: boolean; open_orders: number };
type Entry = { service: string; from: string; to: string; by: string; reason: string; balance_kobo?: number; at: string };
type Service = { service: string; label: string; active: string; aggregators: Option[] };
type List = { services: Service[]; history: Entry[] };
type Report = { name: string; ready: boolean; balance_kobo?: number; blockers: string[]; warnings: string[] };

const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const when = (iso: string) => new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });

/** Admin only. The API answers 404 to everyone else, so a non-admin who finds
 *  this page sees the same "not found" and nothing else. Keys and tokens never
 *  reach this screen: the API does not return them. */
export function AggregatorAdmin() {
  const { data, error, loading, reload } = useApi<List>("/admin/aggregators");
  if (error) return <Notice tone="error">{error === "Not found." ? "This page is not available for your account." : error}</Notice>;
  if (loading || !data) return <p className="text-[14px] text-muted">Loading…</p>;

  const label = (n: string) => data.services.flatMap((s) => s.aggregators).find((a) => a.name === n)?.label ?? n;
  const svcLabel = (code: string) => data.services.find((s) => s.service === code)?.label ?? code;
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <Notice tone="info" title="How a switch works">
        Airtime and data are switched separately. New orders of that service go to the provider you pick. Orders already
        placed stay with the provider that took them, so keep both connected until those are settled. Selling prices do
        not change, so check your margin on the new provider first.
      </Notice>
      {data.services.map((sv) => (
        <section key={sv.service} aria-labelledby={`svc-${sv.service}`} className="flex flex-col gap-5">
          <h2 id={`svc-${sv.service}`} className="text-xl font-semibold text-primary-text">{sv.label}</h2>
          {sv.aggregators.map((a) => (
            <Provider
              key={a.name}
              service={sv}
              option={a}
              activeLabel={label(sv.active)}
              onSwitched={reload}
            />
          ))}
        </section>
      ))}
      <Panel title="Recent switches" lead="Every change is recorded with who made it and why.">
        {data.history.length === 0 ? (
          <p className="text-[14px] text-muted">No switches yet.</p>
        ) : (
          <dl className="divide-y divide-line">
            {data.history.map((h) => (
              <DetailRow
                key={h.at + h.to}
                label={when(h.at)}
                value={`${svcLabel(h.service)}: ${label(h.from)} to ${label(h.to)} by ${h.by || "an admin"}: ${h.reason}`}
              />
            ))}
          </dl>
        )}
      </Panel>
    </div>
  );
}

function Provider({ service, option, activeLabel, onSwitched }: { service: Service; option: Option; activeLabel: string; onSwitched: () => void }) {
  const router = useRouter();
  const [report, setReport] = useState<Report | null>(null);
  const [checking, setChecking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function check() {
    setChecking(true);
    setMsg(null);
    setReport(null);
    setConfirming(false);
    const res = await fetch(`/api/v1/admin/aggregators/${encodeURIComponent(service.service)}/${encodeURIComponent(option.name)}/check`, { cache: "no-store" });
    setChecking(false);
    if (res.status === 401) return router.replace("/login?e=SESSION_EXPIRED");
    if (!res.ok) return setMsg((await readError(res)).message ?? "Could not check.");
    setReport((await res.json()) as Report);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/v1/admin/aggregators/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ service: service.service, to: option.name, reason: reason.trim(), pin }),
    });
    setBusy(false);
    if (res.status === 401) return router.replace("/login?e=SESSION_EXPIRED");
    if (!res.ok) {
      setPin("");
      return setMsg((await readError(res)).message ?? "The switch failed.");
    }
    setConfirming(false);
    setReport(null);
    setReason("");
    setPin("");
    onSwitched();
  }

  return (
    <Panel
      title={option.label}
      lead={option.primary ? "Default provider" : undefined}
      aside={
        option.active ? (
          <span className="rounded-full bg-primary-soft px-3 py-1 text-[12px] font-semibold text-primary-text">Active</span>
        ) : undefined
      }
    >
      <p className="text-[14px] text-muted">
        {option.open_orders === 0
          ? `No ${service.label.toLowerCase()} orders waiting on this provider.`
          : `${option.open_orders} ${service.label.toLowerCase()} order${option.open_orders === 1 ? " is" : "s are"} still waiting on this provider.`}
      </p>

      {option.active ? null : (
        <div className="mt-4 flex flex-col gap-4">
          {report ? (
            <div className="flex flex-col gap-3">
              {report.balance_kobo !== undefined ? (
                <dl><DetailRow label="Balance at this provider" value={naira(report.balance_kobo)} /></dl>
              ) : null}
              {report.blockers.map((b) => (
                <Notice key={b} tone="error" title="Cannot switch yet">{b}</Notice>
              ))}
              {report.warnings.map((w) => (
                <Notice key={w} tone="warning">{w}</Notice>
              ))}
              {report.ready ? <p className="text-[14px] text-ink">This provider passed its checks.</p> : null}
            </div>
          ) : null}
          {msg ? <Notice tone="error">{msg}</Notice> : null}

          {confirming ? (
            <form className="flex flex-col gap-4" onSubmit={submit}>
              <Notice tone="warning" title={`Send new ${service.label.toLowerCase()} orders to ${option.label}?`}>
                Customers buying {service.label.toLowerCase()} will be served by {option.label} instead of {activeLabel} from the next order. Existing orders are not moved.
              </Notice>
              <Field label="Reason" hint="Kept in the audit log." maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
              <PasswordField
                label="Your transaction PIN"
                inputMode="numeric"
                maxLength={4}
                autoComplete="off"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                className="max-w-[16rem]"
              />
              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={busy || pin.length !== 4 || reason.trim().length < 3}>
                  {busy ? "Switching…" : `Switch ${service.label.toLowerCase()} to ${option.label}`}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>Cancel</Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Button type="button" variant="outline" onClick={check} disabled={checking}>
                {checking ? "Checking…" : "Check this provider"}
              </Button>
              {report?.ready ? (
                <Button type="button" onClick={() => setConfirming(true)}>Switch {service.label.toLowerCase()} to {option.label}…</Button>
              ) : null}
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}
