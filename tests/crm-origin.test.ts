import assert from "node:assert/strict";
import test from "node:test";
import { crmRequestOrigin, sameOrigin } from "../lib/server/security/origin";

test("CRM behind Railway checks the configured public origin and uses it for form redirects", () => {
  const previous = { ...process.env };
  try {
    Object.assign(process.env, { NODE_ENV: "production" });
    process.env.NEXT_PUBLIC_SITE_URL = "https://autoved-production.up.railway.app/";
    const request = new Request("http://autoved.railway.internal:8080/api/crm/login", {
      headers: { origin: "https://autoved-production.up.railway.app" },
    });
    assert.equal(sameOrigin(request), true);
    assert.equal(new URL("/crm", crmRequestOrigin(request)).href, "https://autoved-production.up.railway.app/crm");
    for (const origin of ["https://other.example", "null", "http://autoved.railway.internal:8080"]) {
      assert.equal(sameOrigin(new Request(request.url, {
        headers: { origin, "x-forwarded-host": "other.example", "x-forwarded-proto": "https" },
      })), false);
    }
    assert.equal(sameOrigin(new Request(request.url)), false);
  } finally {
    process.env = previous;
  }
});

test("local CRM keeps using the request origin even with a production site URL configured", () => {
  const previous = { ...process.env };
  try {
    Object.assign(process.env, { NODE_ENV: "development" });
    process.env.NEXT_PUBLIC_SITE_URL = "https://autoved-production.up.railway.app";
    const request = new Request("http://localhost:3100/api/crm/login", {
      headers: { origin: "http://localhost:3100" },
    });
    assert.equal(sameOrigin(request), true);
    assert.equal(crmRequestOrigin(request), "http://localhost:3100");
  } finally {
    process.env = previous;
  }
});
