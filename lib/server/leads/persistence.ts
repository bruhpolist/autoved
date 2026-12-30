import "server-only";
import { db } from "../db";
import type { LeadRequest, ServerLead } from "@/lib/domain/leads/types";
import { payloadHash } from "../security/idempotency";
import type { LeadDeliveryResult, SubmitLeadResult } from "./submit";

// A session advisory lock serializes retries across app processes. No lead or receipt
// is inserted before Telegram confirms delivery. A receipt lets a DB-save retry skip
// Telegram after a successful notification. A DB outage before receipt commit remains
// an unavoidable ambiguity of two independent services, and is returned as a failure.
export async function deliverAndPersist(
  request: LeadRequest,
  key: string,
  lead: ServerLead,
  deliver: (lead: ServerLead) => Promise<LeadDeliveryResult>,
  requestHash?:string,
): Promise<SubmitLeadResult> {
  const client = await db().connect();
  const hash = requestHash??payloadHash(request);
  try {
    await client.query("SELECT pg_advisory_lock(hashtext($1))", [key]);
    const existing = await client.query<{
      payload_hash: string;
      lead: ServerLead;
      provider: LeadDeliveryResult;
    }>(
      "SELECT payload_hash,lead,provider FROM crm_delivery_receipts WHERE request_key=$1",
      [key],
    );
    const receipt = existing.rows[0];
    if (receipt && receipt.payload_hash !== hash)
      return {
        ok: false,
        leadId: lead.leadId,
        providerResult: {
          success: false,
          provider: "telegram",
          errorCode: "idempotency_conflict",
        },
      };
    const accepted = receipt?.lead ?? lead;
    const providerResult = receipt?.provider ?? (await deliver(accepted));
    if (!providerResult.success)
      return { ok: false, leadId: accepted.leadId, providerResult };
    if (!receipt)
      await client.query(
        "INSERT INTO crm_delivery_receipts(request_key,payload_hash,lead,provider) VALUES($1,$2,$3,$4)",
        [key, hash, JSON.stringify(accepted), JSON.stringify(providerResult)],
      );
    await client.query(
      "INSERT INTO crm_leads(id,request_key,data,received_at) VALUES($1,$2,$3,$4) ON CONFLICT(request_key) DO NOTHING",
      [accepted.leadId, key, JSON.stringify(accepted), accepted.receivedAt],
    );
    return { ok: true, leadId: accepted.leadId, providerResult };
  } finally {
    try {
      await client.query("SELECT pg_advisory_unlock(hashtext($1))", [key]);
    } finally {
      client.release();
    }
  }
}
