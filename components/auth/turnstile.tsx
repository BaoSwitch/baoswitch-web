import Script from "next/script";

/**
 * Cloudflare Turnstile bot check. Renders nothing unless TURNSTILE_SITE_KEY is
 * set, so local dev needs no key. The script finds the div, shows the widget
 * and adds a hidden "cf-turnstile-response" field to the surrounding form; the
 * BFF forwards it to the API, which verifies it. The key is read on the server
 * per request, so changing it in Dokploy needs a restart, not a rebuild.
 */
export function Turnstile() {
  const siteKey = process.env.TURNSTILE_SITE_KEY;
  if (!siteKey) return null;
  return (
    <>
      <div className="cf-turnstile" data-sitekey={siteKey} data-theme="light" data-action="auth" />
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />
    </>
  );
}
