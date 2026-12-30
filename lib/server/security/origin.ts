export function crmRequestOrigin(request: Request) {
  // Railway terminates HTTPS before forwarding to next start. Use the configured
  // public origin for CSRF checks and redirects instead of the internal HTTP URL.
  const url = process.env.NODE_ENV === "production"
    ? process.env.NEXT_PUBLIC_SITE_URL || request.url
    : request.url;
  return new URL(url).origin;
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return Boolean(origin && origin === crmRequestOrigin(request));
}
