import type { NextRequest } from "next/server";
import { api, clientForwardedFor, errorOf, turnstileOf, type Tokens } from "@/lib/server/api";
import { e, redirectTo, sameOrigin } from "@/lib/server/http";
import { getDevice, keepDevice, setSession, setPending } from "@/lib/server/session";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });
  const f = await req.formData();
  const s = (k: string) => String(f.get(k) ?? "").trim();

  const [first, ...rest] = s("name").split(/\s+/).filter(Boolean);
  const password = String(f.get("password") ?? "");
  const phone = s("phone");
  const email = s("email");

  if (!first || !rest.length || !phone || !email) return redirectTo(req, e("/signup", "VALIDATION_FAILED"));
  if (password !== String(f.get("passwordConfirm") ?? "")) return redirectTo(req, e("/signup", "PASSWORD_MISMATCH"));
  if (!f.get("terms")) return redirectTo(req, e("/signup", "TERMS_REQUIRED"));

  const r = await api<{ sent_to?: string; verification_required?: boolean }>("/v1/auth/signup/start", {
    body: { phone, email, channel: "email" },
    forwardedFor: clientForwardedFor(req),
    turnstile: turnstileOf(f),
  });
  if (!r.ok) return redirectTo(req, e("/signup", errorOf(r).code));

  // Email verification switched off on the API: create the account straight away.
  if (r.data?.verification_required === false) {
    const device = await getDevice();
    const t = await api<Tokens>("/v1/auth/signup/verify", {
      body: {
        phone,
        email,
        password,
        first_name: first,
        last_name: rest.join(" "),
        channel: "email",
        device_id: device.id,
        device_name: "Web browser",
      },
      forwardedFor: clientForwardedFor(req),
    });
    if (!t.ok) return keepDevice(redirectTo(req, e("/signup", errorOf(t).code)), device);
    const done = keepDevice(redirectTo(req, "/app"), device);
    setSession(done, t.data);
    return done;
  }

  const res = redirectTo(req, "/verify");
  await setPending(res, {
    kind: "signup",
    phone,
    email,
    first_name: first,
    last_name: rest.join(" "),
    password,
    sent_to: r.data?.sent_to,
  });
  return res;
}
