import type { Inquiry, InquiryResult } from "./schema";

/**
 * INTEGRATION POINT. Validated inquiries leave the site here.
 * Set INQUIRY_WEBHOOK_URL (CRM, automation tool or mail service) and optionally
 * INQUIRY_WEBHOOK_TOKEN, sent as a bearer token. Any 2xx answer counts as accepted.
 * To call a CRM SDK instead, replace the body of this function.
 */
export async function deliverInquiry(inquiry: Inquiry): Promise<InquiryResult> {
  const url = process.env.INQUIRY_WEBHOOK_URL;
  if (!url) return "not_configured";
  const token = process.env.INQUIRY_WEBHOOK_TOKEN;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ ...inquiry, website: undefined, submittedAt: new Date().toISOString() }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error(`Inquiry webhook answered ${res.status}`);
    return res.ok ? "sent" : "failed";
  } catch (error) {
    console.error("Inquiry webhook could not be reached", error instanceof Error ? error.message : error);
    return "failed";
  }
}
