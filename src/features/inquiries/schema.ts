import { z } from "zod";

/** Messages are keys into ui.form.errors, so validation text is translated with the rest of the site. */
const short = z.string().trim().max(160, "long");
const contact = {
  fullName: short.min(2, "fullName"),
  company: short.min(2, "company"),
  email: z.string().trim().max(200, "long").pipe(z.email("email")),
  phone: z.string().trim().regex(/^\+?[\d\s().-]*$/, "phone").refine((v) => {
    const digits = v.replace(/\D/g, "").length;
    return digits >= 7 && digits <= 20;
  }, "phone"),
  industry: z.string().min(1, "industry").max(80),
  size: z.string().min(1, "size").max(80),
  /** Hidden from people; only automated submissions fill it in. */
  website: z.string().max(200).optional(),
};

export const consultationSchema = z.object({
  kind: z.literal("consultation"),
  ...contact,
  erp: short.optional(),
  challenge: z.string().min(1, "challenge").max(120),
  message: z.string().trim().max(3000, "long").optional(),
});

export const demoSchema = z.object({
  kind: z.literal("demo"),
  ...contact,
  modules: z.array(z.string().max(80)).min(1, "modules").max(20),
  contactMethod: z.enum(["email", "phone", "video"], "contactMethod"),
  requirement: z.string().trim().min(20, "requirement").max(3000, "long"),
});

export const inquirySchema = z.discriminatedUnion("kind", [consultationSchema, demoSchema]);

export type Consultation = z.infer<typeof consultationSchema>;
export type Demo = z.infer<typeof demoSchema>;
export type Inquiry = z.infer<typeof inquirySchema>;

/** What the endpoint can answer. "sent" is returned only after the receiving system accepted it. */
export type InquiryResult = "sent" | "not_configured" | "failed" | "invalid";
