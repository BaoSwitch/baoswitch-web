/**
 * Server-side client for the Baoswitch Go API.
 *
 * Browsers never talk to the API directly: they call this app's /api routes,
 * which hold the tokens in httpOnly cookies. That keeps tokens out of
 * JavaScript and removes the need for CORS on the API.
 */
export const API_URL = (process.env.API_URL ?? "http://localhost:8080").replace(/\/$/, "");

export type ApiResult<T = unknown> = {
  ok: boolean;
  status: number;
  data: T;
  retryAfter?: number;
};

export type ApiErrorBody = { code: string; message: string };

export type ApiUser = {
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

export type Tokens = {
  access_token: string;
  expires_in: number;
  refresh_token: string;
  refresh_expires_in: number;
  user: ApiUser;
};

type Opts = {
  method?: string;
  body?: unknown;
  token?: string;
  /** The caller's address, forwarded so the API rate-limits the person, not us. */
  forwardedFor?: string | null;
  idempotencyKey?: string | null;
  /** Cloudflare Turnstile token from the form, for the API's bot check. */
  turnstile?: string | null;
  signal?: AbortSignal;
};

export async function api<T = unknown>(path: string, opts: Opts = {}): Promise<ApiResult<T>> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.forwardedFor) headers["X-Forwarded-For"] = opts.forwardedFor;
  if (opts.turnstile) headers["X-Turnstile-Token"] = opts.turnstile;
  if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey;

  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      cache: "no-store",
      // Never follow a redirect. fetch drops the Authorization header when a
      // redirect changes origin (http -> https counts), so a misconfigured
      // API_URL used to look like an expired session and sign people out.
      redirect: "manual",
      signal: opts.signal ?? AbortSignal.timeout(35_000),
    });
    if (res.status >= 300 && res.status < 400) {
      console.error(
        `API_URL redirects (${res.status} to ${res.headers.get("location") ?? "?"}). ` +
          "Set API_URL to the final https:// address of the API.",
      );
      return {
        ok: false,
        status: 502,
        data: { code: "BAD_GATEWAY", message: "We couldn't reach the server. Try again shortly." } as T,
      };
    }
    const text = await res.text();
    let data: unknown = undefined;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { code: "BAD_GATEWAY", message: "Unexpected response from the server." };
      }
    }
    const retry = Number(res.headers.get("Retry-After"));
    return {
      ok: res.ok,
      status: res.status,
      data: data as T,
      retryAfter: Number.isFinite(retry) && retry > 0 ? retry : undefined,
    };
  } catch {
    return {
      ok: false,
      status: 503,
      data: { code: "SERVICE_UNREACHABLE", message: "We couldn't reach the server. Try again shortly." } as T,
    };
  }
}

export function errorOf(r: ApiResult): ApiErrorBody {
  const d = r.data as Partial<ApiErrorBody> | undefined;
  return {
    code: d?.code ?? "ERROR",
    message: d?.message ?? "Something went wrong. Please try again.",
  };
}

/** The first address in X-Forwarded-For, which is the original caller. */
export function clientForwardedFor(req: Request): string | null {
  return req.headers.get("x-forwarded-for");
}

/** The token the Turnstile widget put in the form, if any. The widget adds it
 *  as a hidden "cf-turnstile-response" field; the API does the verifying. */
export function turnstileOf(f: FormData): string | null {
  const t = f.get("cf-turnstile-response");
  return typeof t === "string" && t ? t : null;
}
