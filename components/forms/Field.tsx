import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";

export const inputClass =
  "mt-2 block w-full rounded-lg border bg-bg-elev px-3.5 text-base text-fg placeholder:text-fg-subtle transition-colors duration-200 " +
  "hover:border-line-strong focus-visible:border-accent disabled:opacity-50 aria-[invalid=true]:border-danger";

/** Label, control, hint and error, wired together for assistive technology. */
export function Field({
  id,
  label,
  hint,
  error,
  optional,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {optional ? <span className="font-normal text-fg-subtle"> (optional)</span> : null}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-sm text-fg-subtle">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-2 flex items-start gap-1.5 text-sm text-danger">
          <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function describedBy(id: string, hint?: string, error?: string) {
  return cn(hint && `${id}-hint`, error && `${id}-error`) || undefined;
}

export type ConsentDoc = { href: string; label: string };

/**
 * The required "I agree" tick-box. Links open in a new tab so the form keeps what was typed.
 * The server checks the same tick and records it with the submission.
 */
export function ConsentBox({
  id,
  checked,
  onChange,
  onBlur,
  error,
  docs,
  extra,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  onBlur?: () => void;
  error?: string;
  docs: ConsentDoc[];
  /** A further confirmation, written after the documents. */
  extra?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="flex items-start gap-3 text-sm">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          onBlur={onBlur}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-4 shrink-0 accent-accent"
        />
        <span className="text-fg-muted">
          I have read and agree to the{" "}
          {docs.map((d, i) => (
            <span key={d.href}>
              {i > 0 ? (i === docs.length - 1 ? " and the " : ", the ") : null}
              <a href={d.href} target="_blank" rel="noopener" className="text-accent underline-offset-2 hover:underline">
                {d.label}
              </a>
            </span>
          ))}
          .{extra ? ` ${extra}` : ""}
        </span>
      </label>
      {error ? (
        <p id={`${id}-error`} className="mt-2 flex items-start gap-1.5 text-sm text-danger">
          <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** The documents each form asks people to accept. */
export const CONSENT = {
  site: [
    { href: "/legal/website-terms", label: "website terms" },
    { href: "/legal/privacy", label: "privacy policy" },
  ],
  sale: [
    { href: "/legal/terms", label: "terms of sale" },
    { href: "/legal/privacy", label: "privacy policy" },
  ],
  supplier: [
    { href: "/legal/supplier-terms", label: "supplier terms" },
    { href: "/legal/privacy", label: "privacy policy" },
  ],
  complaint: [
    { href: "/legal/returns", label: "returns and warranty policy" },
    { href: "/legal/privacy", label: "privacy policy" },
  ],
  privacy: [{ href: "/legal/privacy", label: "privacy policy" }],
} satisfies Record<string, ConsentDoc[]>;

/** Off-screen honeypot. Hidden from people and assistive tech; bots tend to fill it. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}
