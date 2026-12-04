"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export type ApiState<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
  reload: () => void;
};

/** Milliseconds until the next refresh, given the latest answer; 0 stops. Pass
 *  a function that lives outside the component so it stays the same between
 *  renders. */
export type PollFn<T> = (data: T | null) => number;

/** GETs a Baoswitch API path through this app's /api/v1 proxy. A 401 means the
 *  session is gone, so the person goes back to sign in. With `poll`, it
 *  refreshes itself quietly (no loading flash) after each answer. */
export function useApi<T>(path: string, poll?: PollFn<T>): ApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const ctl = new AbortController();
    fetch(`/api/v1${path}`, { signal: ctl.signal, cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/login?e=SESSION_EXPIRED");
          return;
        }
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.message ?? "Something went wrong.");
        setData(body as T);
        setError(null);
      })
      .catch((err: unknown) => {
        if ((err as Error).name !== "AbortError") setError((err as Error).message);
      })
      .finally(() => {
        if (!ctl.signal.aborted) setLoading(false);
      });
    return () => ctl.abort();
  }, [path, tick, router]);

  useEffect(() => {
    const ms = poll?.(data) ?? 0;
    if (ms <= 0) return;
    const id = window.setTimeout(() => setTick((t) => t + 1), ms);
    return () => window.clearTimeout(id);
  }, [data, error, poll]);

  return { data, error, loading, reload: useCallback(() => {
      setLoading(true);
      setTick((t) => t + 1);
    }, []) };
}

export type Wallet = {
  available_kobo: number;
  held_kobo: number;
  frozen_kobo: number;
  limits?: {
    min_kobo: number;
    per_deposit_kobo: number;
    daily_kobo: number;
    balance_cap_kobo: number;
    remaining_today_kobo: number;
  };
};

export type DedicatedAccount = {
  status: "NONE" | "PENDING" | "ACTIVE" | "FAILED";
  bank_name?: string;
  account_number?: string;
  account_name?: string;
  bvn_last4?: string;
  failure_reason?: string;
  attempts_left?: number;
  /** The transfer fee in basis points (100 = 1%), and its cap in kobo. */
  fee_bps?: number;
  fee_cap_kobo?: number;
  /** True when the form would also need the person's own bank account. Only
   *  Paystack asks for that; this app is Monnify-only and never does. */
  requires_bank_account?: boolean;
};

export type DepositStatus = "PENDING" | "SUCCESS" | "FAILED" | "ABANDONED" | "HELD" | "REVIEW";

/** One top-up. For a bank transfer, amount_kobo is what reached the wallet
 *  (the transfer minus the gateway fee) and charge_kobo is what was sent. */
export type Deposit = {
  reference: string;
  status: DepositStatus;
  amount_kobo: number;
  fee_kobo: number;
  charge_kobo: number;
  channel?: string;
  paid_at?: string;
  created_at: string;
};

/** Kobo (what the API speaks) to naira for display. Never the other way by
 *  float maths: amounts sent to the API stay integer kobo. */
export const naira = (kobo: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(kobo / 100);

/** Lagos time, which is what a bank statement will show. */
export const lagosTime = (iso: string) =>
  new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  }).format(new Date(iso));

export type Me = {
  id: string;
  phone: string;
  email?: string;
  first_name: string;
  last_name: string;
  tier: number;
  pin_set?: boolean;
  email_verified?: boolean;
  phone_verified?: boolean;
};

/** The signed-in person's profile. */
export const useMe = () => {
  const r = useApi<{ user: Me }>("/me");
  return { ...r, user: r.data?.user ?? null };
};

export type Transaction = {
  id: string;
  kind: "purchase" | "top_up";
  reference: string;
  status: string;
  amount_kobo: number;
  fee_kobo: number;
  service_type?: string;
  product_name?: string;
  provider_code?: string;
  provider_name?: string;
  recipient?: string;
  face_value_kobo?: number;
  provider_ref?: string;
  failure_message?: string;
  refunded?: boolean;
  channel?: string;
  charge_kobo?: number;
  created_at: string;
  completed_at?: string;
};

export type ServiceType = "AIRTIME" | "DATA" | "ELECTRICITY" | "CABLE";

export type CatalogProvider = { id: string; code: string; name: string; logo_url: string };
export type CatalogService = { code: ServiceType; name: string; providers: CatalogProvider[] };
export type Product = {
  id: string;
  name: string;
  validity?: string;
  variable_amount: boolean;
  price_kobo?: number;
  min_kobo?: number;
  max_kobo?: number;
  discount_bps?: number;
};

export type OrderStatus = "PENDING" | "PROCESSING" | "SUCCESSFUL" | "FAILED" | "UNDER_REVIEW";
export type Order = {
  id: string;
  reference: string;
  status: OrderStatus;
  service_type: string;
  product_id: string;
  recipient: string;
  face_value_kobo: number;
  amount_kobo: number;
  fee_kobo: number;
  provider_ref?: string;
  failure_code?: string;
  failure_message?: string;
  /** Electricity token; only on a successful order, only for its owner. */
  token?: string;
  created_at: string;
  completed_at?: string;
};

/** The three states the status pill knows, from any order or top-up status. */
export function pillStatus(status: string): "successful" | "pending" | "failed" {
  if (status === "SUCCESSFUL" || status === "SUCCESS") return "successful";
  if (status === "FAILED" || status === "ABANDONED") return "failed";
  return "pending";
}

export function txTitle(t: Transaction): string {
  if (t.kind === "top_up") return "Wallet top-up";
  const names: Record<string, string> = { AIRTIME: "Airtime", DATA: "Data", CABLE: "Cable TV", ELECTRICITY: "Electricity" };
  const svc = names[t.service_type ?? ""] ?? t.service_type ?? "Purchase";
  return `${svc} · ${t.provider_name ?? t.provider_code ?? ""}`.replace(/ · $/, "");
}
