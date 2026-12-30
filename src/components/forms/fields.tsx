"use client";

import type { ComponentProps, ReactNode } from "react";

interface Base {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: string;
  className?: string;
}

function Shell({ id, label, hint, error, optional, className = "", children }: Base & { children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label} {optional && <span className="font-normal text-muted">({optional})</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="note mt-1.5">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-[0.92rem] text-fault">{error}</p>}
    </div>
  );
}

const aria = ({ id, hint, error }: Base) => ({
  id,
  "aria-invalid": !!error,
  "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
});

const split = <P extends Base>({ label, hint, error, optional, className, ...rest }: P) => ({ base: { id: rest.id, label, hint, error, optional, className }, rest });

export function TextField(props: Base & Omit<ComponentProps<"input">, "id" | "className">) {
  const { base, rest } = split(props);
  return <Shell {...base}><input {...rest} {...aria(base)} className="field" /></Shell>;
}

export function TextArea(props: Base & Omit<ComponentProps<"textarea">, "id" | "className">) {
  const { base, rest } = split(props);
  return <Shell {...base}><textarea rows={5} {...rest} {...aria(base)} className="field" /></Shell>;
}

export function Select({ choose, options, ...props }: Base & Omit<ComponentProps<"select">, "id" | "className"> & { choose: string; options: string[] }) {
  const { base, rest } = split(props);
  return (
    <Shell {...base}>
      <select {...rest} {...aria(base)} className="field">
        <option value="">{choose}</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </Shell>
  );
}
