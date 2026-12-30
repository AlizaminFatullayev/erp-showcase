"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import type { Content } from "@/content";
import { site } from "@/content/site";
import { consultationSchema, demoSchema, type Consultation, type Demo, type InquiryResult } from "@/features/inquiries/schema";
import { Fact } from "@/components/ui/placeholder";
import { Select, TextArea, TextField } from "./fields";

type Text = Content["ui"]["form"];
type Outcome = Exclude<InquiryResult, "invalid">;

interface Props {
  text: Text;
  industries: string[];
}

function useInquiry<T extends Consultation | Demo>() {
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [copyText, setCopyText] = useState("");
  const submit = async (data: T, readable: [string, string | undefined][]) => {
    setCopyText(readable.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n"));
    setOutcome(null);
    // A static host has no endpoint to receive the request.
    if (process.env.NEXT_PUBLIC_STATIC === "1") return setOutcome("not_configured");
    try {
      const res = await fetch("/api/inquiries", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
      const { result } = (await res.json()) as { result: InquiryResult };
      setOutcome(result === "sent" || result === "not_configured" ? result : "failed");
    } catch {
      setOutcome("failed");
    }
  };
  return { outcome, copyText, submit };
}

function OutcomeNotice({ outcome, copyText, text }: { outcome: Outcome; copyText: string; text: Text }) {
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus(), []);
  const sent = outcome === "sent";
  const title = sent ? text.sentTitle : outcome === "not_configured" ? text.notConfiguredTitle : text.failedTitle;
  const body = sent ? text.sentText : outcome === "not_configured" ? text.notConfiguredText : text.failedText;
  return (
    <div ref={box} tabIndex={-1} role={sent ? "status" : "alert"} className={`border-l-4 bg-ground p-6 ${sent ? "border-accent" : "border-amber"}`}>
      <h2 className="subtitle">{title}</h2>
      <p className="mt-2 text-soft">{body}</p>
      {!sent && (
        <>
          <p className="mt-3"><Fact value={site.email} /></p>
          <pre className="scrollbar-thin mt-4 max-h-52 overflow-auto border border-edge bg-ink p-4 font-sans text-[0.92rem] whitespace-pre-wrap text-soft">{copyText}</pre>
          <button
            type="button"
            className="btn btn-small btn-secondary mt-4"
            onClick={async () => {
              await navigator.clipboard.writeText(copyText);
              setCopied(true);
            }}
          >
            {copied ? text.copied : text.copy}
          </button>
        </>
      )}
    </div>
  );
}

const messages = (errors: FieldErrors, text: Text) => (name: string) => {
  const key = errors[name]?.message as keyof Text["errors"] | undefined;
  return key ? (text.errors[key] ?? text.fix) : undefined;
};

function Footer({ text, busy, invalid, label }: { text: Text; busy: boolean; invalid: boolean; label: string }) {
  return (
    <div className="sm:col-span-2">
      {invalid && <p role="alert" className="mb-4 text-fault">{text.fix}</p>}
      <button type="submit" disabled={busy} className="btn btn-primary w-full disabled:opacity-60 sm:w-auto">
        {busy ? text.sending : label}
      </button>
      <p className="note mt-4">
        {text.privacy} <Link href="/privacy" className="link">{text.privacyLink}</Link>
      </p>
    </div>
  );
}

const trap = "absolute -left-[9999px] size-px overflow-hidden";

export function ConsultationForm({ text, industries }: Props) {
  const { register, handleSubmit, formState } = useForm<Consultation>({ resolver: zodResolver(consultationSchema), defaultValues: { kind: "consultation" } });
  const { outcome, copyText, submit } = useInquiry<Consultation>();
  const err = messages(formState.errors, text);
  if (outcome === "sent") return <OutcomeNotice outcome={outcome} copyText={copyText} text={text} />;
  const onSubmit = handleSubmit((d) =>
    submit(d, [
      [text.fullName, d.fullName], [text.company, d.company], [text.email, d.email], [text.phone, d.phone],
      [text.industry, d.industry], [text.size, d.size], [text.erp, d.erp], [text.challenge, d.challenge], [text.message, d.message],
    ]),
  );
  return (
    <>
      {outcome && <div className="mb-10"><OutcomeNotice key={copyText} outcome={outcome} copyText={copyText} text={text} /></div>}
      <form noValidate onSubmit={onSubmit} className="relative grid gap-x-5 gap-y-6 sm:grid-cols-2">
        <TextField id="fullName" label={text.fullName} autoComplete="name" error={err("fullName")} {...register("fullName")} />
        <TextField id="company" label={text.company} autoComplete="organization" error={err("company")} {...register("company")} />
        <TextField id="email" type="email" label={text.email} autoComplete="email" error={err("email")} {...register("email")} />
        <TextField id="phone" type="tel" label={text.phone} autoComplete="tel" error={err("phone")} {...register("phone")} />
        <Select id="industry" label={text.industry} choose={text.choose} options={[...industries, text.otherIndustry]} error={err("industry")} {...register("industry")} />
        <Select id="size" label={text.size} choose={text.choose} options={text.sizes} error={err("size")} {...register("size")} />
        <TextField id="erp" label={text.erp} optional={text.optional} hint={text.erpHint} error={err("erp")} {...register("erp")} />
        <Select id="challenge" label={text.challenge} choose={text.choose} options={text.challenges} error={err("challenge")} {...register("challenge")} />
        <TextArea id="message" label={text.message} optional={text.optional} error={err("message")} className="sm:col-span-2" {...register("message")} />
        <div aria-hidden className={trap}><input tabIndex={-1} autoComplete="off" {...register("website")} /></div>
        <Footer text={text} busy={formState.isSubmitting} invalid={formState.isSubmitted && !formState.isValid} label={text.submitConsult} />
      </form>
    </>
  );
}

export function DemoForm({ text, industries, modules }: Props & { modules: string[] }) {
  const { register, handleSubmit, formState } = useForm<Demo>({ resolver: zodResolver(demoSchema), defaultValues: { kind: "demo", modules: [] } });
  const { outcome, copyText, submit } = useInquiry<Demo>();
  const err = messages(formState.errors, text);
  if (outcome === "sent") return <OutcomeNotice outcome={outcome} copyText={copyText} text={text} />;
  const onSubmit = handleSubmit((d) =>
    submit(d, [
      [text.modules, d.modules.join(", ")], [text.requirement, d.requirement], [text.fullName, d.fullName], [text.company, d.company],
      [text.email, d.email], [text.phone, d.phone], [text.industry, d.industry], [text.size, d.size], [text.contactMethod, text.methods[d.contactMethod]],
    ]),
  );
  return (
    <>
      {outcome && <div className="mb-10"><OutcomeNotice key={copyText} outcome={outcome} copyText={copyText} text={text} /></div>}
      <form noValidate onSubmit={onSubmit} className="relative grid gap-x-5 gap-y-6 sm:grid-cols-2">
        <fieldset aria-describedby={err("modules") ? "modules-error" : undefined} className="sm:col-span-2">
          <legend className="mb-2.5 font-semibold">{text.modules}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {modules.map((m) => (
              <label key={m} className="flex min-h-12 cursor-pointer items-center gap-3 border border-edge-strong bg-ground px-3.5 py-2.5 transition-colors hover:border-steel has-checked:border-accent">
                <input type="checkbox" value={m} className="size-4.5 shrink-0 accent-accent" {...register("modules")} />
                {m}
              </label>
            ))}
          </div>
          {err("modules") && <p id="modules-error" className="mt-1.5 text-[0.92rem] text-fault">{err("modules")}</p>}
        </fieldset>
        <TextArea id="requirement" label={text.requirement} hint={text.requirementHint} error={err("requirement")} className="sm:col-span-2" {...register("requirement")} />
        <TextField id="fullName" label={text.fullName} autoComplete="name" error={err("fullName")} {...register("fullName")} />
        <TextField id="company" label={text.company} autoComplete="organization" error={err("company")} {...register("company")} />
        <TextField id="email" type="email" label={text.email} autoComplete="email" error={err("email")} {...register("email")} />
        <TextField id="phone" type="tel" label={text.phone} autoComplete="tel" error={err("phone")} {...register("phone")} />
        <Select id="industry" label={text.industry} choose={text.choose} options={[...industries, text.otherIndustry]} error={err("industry")} {...register("industry")} />
        <Select id="size" label={text.size} choose={text.choose} options={text.sizes} error={err("size")} {...register("size")} />
        <fieldset aria-describedby={err("contactMethod") ? "method-error" : undefined} className="sm:col-span-2">
          <legend className="mb-2 font-semibold">{text.contactMethod}</legend>
          <div className="flex flex-wrap gap-x-8 gap-y-1">
            {(Object.entries(text.methods) as [Demo["contactMethod"], string][]).map(([v, label]) => (
              <label key={v} className="flex min-h-11 cursor-pointer items-center gap-2.5">
                <input type="radio" value={v} className="size-4.5 accent-accent" {...register("contactMethod")} />
                {label}
              </label>
            ))}
          </div>
          {err("contactMethod") && <p id="method-error" className="mt-1.5 text-[0.92rem] text-fault">{err("contactMethod")}</p>}
        </fieldset>
        <div aria-hidden className={trap}><input tabIndex={-1} autoComplete="off" {...register("website")} /></div>
        <Footer text={text} busy={formState.isSubmitting} invalid={formState.isSubmitted && !formState.isValid} label={text.submitDemo} />
      </form>
    </>
  );
}
