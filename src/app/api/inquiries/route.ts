import { deliverInquiry } from "@/features/inquiries/deliver";
import { inquirySchema, type InquiryResult } from "@/features/inquiries/schema";

const status: Record<InquiryResult, number> = { sent: 200, not_configured: 503, failed: 502, invalid: 422 };
const answer = (result: InquiryResult) => Response.json({ result }, { status: status[result] });

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 20_000) return answer("invalid");
  const body = await request.json().catch(() => null);
  const parsed = inquirySchema.safeParse(body);
  // A filled trap field is rejected openly: claiming success would be a false confirmation.
  if (!parsed.success || parsed.data.website) return answer("invalid");
  return answer(await deliverInquiry(parsed.data));
}
