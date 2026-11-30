"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Panel, DetailRow, Notice } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Field, PasswordField } from "@/components/ui/field";
import { readError } from "@/lib/errors";
import { useMe } from "@/lib/use-api";

async function call(path: string, method: string, body: unknown, onExpired: () => void) {
  const res = await fetch(`/api/v1${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.status === 401) {
    onExpired();
    return { ok: false as const, message: "Please sign in again." };
  }
  if (res.ok) return { ok: true as const, data: (await res.json().catch(() => null)) as { challenge_id?: string; sent_to?: string } | null };
  return { ok: false as const, message: (await readError(res)).message ?? "Something went wrong." };
}

export function ProfileSettings() {
  const { user, loading, error, reload } = useMe();
  if (error) return <Notice tone="error">{error}</Notice>;
  if (loading || !user) return <p className="text-[14px] text-muted">Loading…</p>;
  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <Panel title="Your details">
        <dl className="divide-y divide-line">
          <DetailRow label="Name" value={`${user.first_name} ${user.last_name}`} />
          <DetailRow label="Phone" value={`${user.phone}${user.phone_verified ? " (verified)" : " (not verified)"}`} />
          <DetailRow label="Email" value={user.email ? `${user.email}${user.email_verified ? " (verified)" : " (not verified)"}` : "-"} />
        </dl>
      </Panel>
      <Panel title="Transaction PIN" lead="The 4-digit PIN you enter to pay.">
        {user.pin_set ? <ChangePin onDone={reload} /> : <SetPin onDone={reload} />}
      </Panel>
    </div>
  );
}

function SetPin({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const expired = () => router.replace("/login?e=SESSION_EXPIRED");
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [challenge, setChallenge] = useState<{ id: string; to?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 4);

  async function start(e: FormEvent) {
    e.preventDefault();
    if (pin !== again) return setMsg("The two PINs do not match.");
    setBusy(true);
    setMsg(null);
    const r = await call("/auth/pin/start", "POST", { pin }, expired);
    setBusy(false);
    if (!r.ok) return setMsg(r.message);
    if (!r.data?.challenge_id) return setMsg("Could not start. Please try again.");
    setChallenge({ id: r.data.challenge_id, to: r.data.sent_to });
  }

  async function finish(e: FormEvent) {
    e.preventDefault();
    if (!challenge) return;
    setBusy(true);
    setMsg(null);
    const r = await call("/auth/pin", "POST", { password, challenge_id: challenge.id, otp, pin }, expired);
    setBusy(false);
    if (!r.ok) return setMsg(r.message);
    setPin("");
    setAgain("");
    setPassword("");
    onDone();
  }

  return challenge ? (
    <form className="flex flex-col gap-4" onSubmit={finish}>
      <Notice title="Check your messages">We sent a 6-digit code{challenge.to ? ` to ${challenge.to}` : ""}.</Notice>
      <Field label="6-digit code" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} />
      <PasswordField label="Your account password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {msg ? <Notice tone="error">{msg}</Notice> : null}
      <div><Button type="submit" size="md" disabled={busy || otp.length !== 6 || !password}>{busy ? "Saving…" : "Save PIN"}</Button></div>
    </form>
  ) : (
    <form className="flex flex-col gap-4" onSubmit={start}>
      <Notice title="Not your password">Pick 4 digits that are hard to guess: no 1234, repeats or the end of your phone number.</Notice>
      <PasswordField label="New PIN" inputMode="numeric" maxLength={4} autoComplete="off" value={pin} onChange={(e) => setPin(digits(e.target.value))} className="max-w-[16rem]" />
      <PasswordField label="Confirm PIN" inputMode="numeric" maxLength={4} autoComplete="off" value={again} onChange={(e) => setAgain(digits(e.target.value))} className="max-w-[16rem]" />
      {msg ? <Notice tone="error">{msg}</Notice> : null}
      <div><Button type="submit" size="md" disabled={busy || pin.length !== 4 || again.length !== 4}>{busy ? "Sending code…" : "Send me a code"}</Button></div>
    </form>
  );
}

function ChangePin({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const expired = () => router.replace("/login?e=SESSION_EXPIRED");
  const [current, setCurrent] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 4);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await call("/auth/pin", "PUT", { current_pin: current, pin }, expired);
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.message });
    setCurrent("");
    setPin("");
    setMsg({ ok: true, text: "PIN changed." });
    onDone();
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={submit}>
      <PasswordField label="Current PIN" inputMode="numeric" maxLength={4} autoComplete="off" value={current} onChange={(e) => setCurrent(digits(e.target.value))} className="max-w-[16rem]" />
      <PasswordField label="New PIN" inputMode="numeric" maxLength={4} autoComplete="off" value={pin} onChange={(e) => setPin(digits(e.target.value))} className="max-w-[16rem]" />
      {msg ? <Notice tone={msg.ok ? "info" : "error"}>{msg.text}</Notice> : null}
      <p className="text-[13px] text-muted">If it says you need to sign in again, sign out, sign back in, and retry within 5 minutes.</p>
      <div><Button type="submit" size="md" disabled={busy || current.length !== 4 || pin.length !== 4}>{busy ? "Saving…" : "Change PIN"}</Button></div>
    </form>
  );
}
