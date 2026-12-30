import assert from "node:assert/strict";
import test, { after } from "node:test";
import { randomUUID } from "node:crypto";
import { db } from "../../lib/server/db";
import {
  saveVehicle,
  getVehicleRecord,
  publicVehicle,
} from "../../lib/server/crm/vehicles";
import {
  emptyVehicle,
  mergeVehicle,
  vehicleReadiness,
} from "../../lib/domain/crm/vehicles";
import { demoVehicles } from "../../lib/data/vehicles";
import { hashPassword, verifyPassword } from "../../lib/server/crm/password";
import { deliverAndPersist } from "../../lib/server/leads/persistence";
import { createVehicleLeadSnapshot } from "../../lib/domain/leads/snapshots";
import { normalizeServerLead } from "../../lib/server/leads/submit";
process.env.DATABASE_URL =
  process.env.CRM_TEST_DATABASE_URL ??
  "postgresql://localhost:5432/autoved_crm_test";
const vehicleIds: string[] = [];
const requestKeys: string[] = [];
const staffId = randomUUID();
test.before(async () => {
  await db().query(
    "INSERT INTO crm_users(id,username,password_hash) VALUES($1,$2,$3)",
    [staffId, `test-${staffId}`, await hashPassword("test-password")],
  );
});
after(async () => {
  await db().query("DELETE FROM crm_audit WHERE actor_id=$1", [staffId]);
  await db().query("DELETE FROM crm_vehicles WHERE id=ANY($1)", [vehicleIds]);
  await db().query("DELETE FROM crm_leads WHERE request_key=ANY($1)", [
    requestKeys,
  ]);
  await db().query(
    "DELETE FROM crm_delivery_receipts WHERE request_key=ANY($1)",
    [requestKeys],
  );
  await db().query("DELETE FROM crm_users WHERE id=$1", [staffId]);
  await db().end();
});

test("passwords have independent salted hashes and reject invalid secrets", async () => {
  const hash = await hashPassword("admin");
  assert.notEqual(hash, await hashPassword("admin"));
  assert.equal(await verifyPassword("admin", hash), true);
  assert.equal(await verifyPassword("wrong", hash), false);
  assert.equal(await verifyPassword("admin", "broken"), false);
});
test("nested patches preserve full history, categories, labels and unknown-to-form data", () => {
  const original = demoVehicles.find((v) => v.id === "bmwx3-2021")!;
  const changed = mergeVehicle(original, { pricing: { amount: 12345 } });
  assert.equal(changed.pricing.amount, 12345);
  assert.deepEqual(changed.history, original.history);
  assert.deepEqual(changed.inspection, original.inspection);
  assert.deepEqual(changed.content, original.content);
  assert.deepEqual(changed.specification, original.specification);
  assert.throws(() =>
    mergeVehicle(original, { specification: { fuelType: "electric" } }),
  );
  assert.throws(() => mergeVehicle(original, { pricing: { currency: "EUR" } }));
  assert.throws(() =>
    mergeVehicle(original, {
      media: [
        {
          id: "test",
          type: "image",
          url: "https://evil.example/a",
          alt: "x",
          sortOrder: 0,
        },
      ],
    }),
  );
});
test("invalid direct publish is rejected without a partially saved record", async () => {
  const id = randomUUID();
  vehicleIds.push(id);
  assert.ok(
    vehicleReadiness(emptyVehicle(id)).some((i) => i.severity === "error"),
  );
  await assert.rejects(
    saveVehicle(staffId, id, emptyVehicle(id), 0, "publish"),
    /Укажите марку/,
  );
  assert.equal(await getVehicleRecord(id), null);
});
test("draft changes stay private, publication is versioned, and hide removes direct ID and slug", async () => {
  const id = randomUUID();
  vehicleIds.push(id);
  const data = structuredClone(demoVehicles[0]);
  data.id = id;
  data.slug = `test-${id}`;
  data.identity.vin = "WBA12345678901234";
  await saveVehicle(staffId, id, data, 0, "publish");
  assert.equal((await publicVehicle(id))?.identity.vin, undefined);
  assert.equal(
    (await getVehicleRecord(id))?.draft.identity.vin,
    data.identity.vin,
  );
  await saveVehicle(staffId, id, { pricing: { amount: 12345 } }, 1, "save");
  assert.equal((await publicVehicle(id))?.pricing.amount, data.pricing.amount);
  assert.equal((await getVehicleRecord(id))?.draft.pricing.amount, 12345);
  await assert.rejects(
    saveVehicle(staffId, id, { pricing: { amount: 9 } }, 1, "save"),
    /изменён другим/,
  );
  await saveVehicle(
    staffId,
    id,
    { availability: { status: "sold" } },
    2,
    "publish",
  );
  assert.equal((await publicVehicle(id))?.availability.status, "sold");
  assert.equal((await publicVehicle(data.slug))?.pricing.amount, 12345);
  await saveVehicle(staffId, id, {}, 3, "hide");
  assert.equal(await publicVehicle(id), undefined);
  assert.equal(await publicVehicle(data.slug), undefined);
  await saveVehicle(staffId, id, {}, 4, "show");
  assert.equal((await publicVehicle(data.slug))?.availability.status, "sold");
});
test("Telegram rejection writes neither a receipt nor an accepted lead", async () => {
  const key = randomUUID();
  requestKeys.push(key);
  const request = {
    contact: { name: "Persistence test", phone: "+375290000000" },
    snapshot: createVehicleLeadSnapshot(demoVehicles[0]),
  };
  const result = await deliverAndPersist(
    request,
    key,
    normalizeServerLead(request),
    async () => ({
      provider: "telegram",
      success: false,
      errorCode: "provider_rejected",
    }),
  );
  assert.equal(result.ok, false);
  assert.equal(
    (await db().query("SELECT 1 FROM crm_leads WHERE request_key=$1", [key]))
      .rowCount,
    0,
  );
  assert.equal(
    (
      await db().query(
        "SELECT 1 FROM crm_delivery_receipts WHERE request_key=$1",
        [key],
      )
    ).rowCount,
    0,
  );
});
test("successful Telegram delivery precedes persistence; concurrent retry sends once and preserves snapshot", async () => {
  const key = randomUUID();
  requestKeys.push(key);
  const request = {
    contact: { name: "Persistence test", phone: "+375290000000" },
    snapshot: createVehicleLeadSnapshot(demoVehicles[0]),
    comment: "Original request",
  };
  let calls = 0;
  const deliver = async () => {
    calls++;
    assert.equal(
      (await db().query("SELECT 1 FROM crm_leads WHERE request_key=$1", [key]))
        .rowCount,
      0,
    );
    return {
      provider: "telegram" as const,
      success: true,
      externalId: "integration-message",
    };
  };
  const results = await Promise.all([
    deliverAndPersist(request, key, normalizeServerLead(request), deliver),
    deliverAndPersist(request, key, normalizeServerLead(request), deliver),
  ]);
  assert.equal(calls, 1);
  assert.ok(results.every((r) => r.ok));
  assert.equal(results[0].leadId, results[1].leadId);
  const saved = await db().query(
    "SELECT data FROM crm_leads WHERE request_key=$1",
    [key],
  );
  assert.equal(saved.rowCount, 1);
  assert.deepEqual(saved.rows[0].data.snapshot, request.snapshot);
  assert.equal(saved.rows[0].data.comment, request.comment);
  const conflict = await deliverAndPersist(
    { ...request, comment: "different" },
    key,
    normalizeServerLead(request),
    deliver,
  );
  assert.equal(conflict.ok, false);
  assert.equal(conflict.providerResult.errorCode, "idempotency_conflict");
});
test("a stored successful Telegram receipt recovers a missing lead without another message", async () => {
  const key = randomUUID();
  requestKeys.push(key);
  const request = {
    contact: { name: "Recovery test", phone: "+375290000000" },
    snapshot: createVehicleLeadSnapshot(demoVehicles[0]),
  };
  const lead = normalizeServerLead(request);
  let calls = 0;
  const deliver = async () => {
    calls++;
    return {
      provider: "telegram" as const,
      success: true,
      externalId: "saved-message",
    };
  };
  await deliverAndPersist(request, key, lead, deliver);
  await db().query("DELETE FROM crm_leads WHERE request_key=$1", [key]);
  await deliverAndPersist(request, key, normalizeServerLead(request), deliver);
  assert.equal(calls, 1);
  assert.equal(
    (await db().query("SELECT id FROM crm_leads WHERE request_key=$1", [key]))
      .rows[0].id,
    lead.leadId,
  );
});
