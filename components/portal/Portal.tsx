"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { SUBMISSION_KINDS, TERMS_STATEMENTS, VAULT_FILE, type Agreement, fieldsOf, fileHref, kindOf, type PortalFile, type SubmissionKind, type SupplierProfile, type TeamRequest } from "@/lib/portal";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { inputClass } from "@/components/forms/Field";
import { Uploader } from "./Uploader";
import { SignOut } from "@/components/auth/SignIn";
import { COMPANY, listJoin } from "@/lib/config";

async function post(body: Record<string, unknown>) {
  const res = await fetch("/api/portal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; ref?: string };
  if (!res.ok || !data.ok) throw new Error(data.error ?? `Something went wrong (${res.status}). Please try again.`);
  return data;
}

/** Asks before the tab closes or reloads while a form holds unsaved work. */
function useLeaveWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}

const ctl = cn(inputClass, "mt-1.5 h-11 border-line");
const area = cn(inputClass, "mt-1.5 border-line py-2.5");
const lbl = "block text-sm font-medium";
const opt = <span className="font-normal text-fg-subtle"> (optional)</span>;

function Msg({ m }: { m: { ok: boolean; text: string } | null }) {
  return m ? (
    <p role={m.ok ? "status" : "alert"} className={cn("text-sm", m.ok ? "text-fg-muted" : "text-danger")}>
      {m.text}
    </p>
  ) : null;
}

const PROFILE_FIELDS: { k: keyof SupplierProfile; label: string; required?: boolean; long?: boolean; placeholder?: string; half?: boolean }[] = [
  { k: "legalName", label: "Legal name of the company", required: true, placeholder: "Shakti Motors Private Limited" },
  { k: "tradeName", label: "Trade name", placeholder: "If different" },
  { k: "address", label: "Registered address", required: true, long: true },
  { k: "city", label: "City", required: true, half: true },
  { k: "state", label: "State", required: true, half: true },
  { k: "gstin", label: "GSTIN", required: true, placeholder: "24ABCDE1234F1Z5", half: true },
  { k: "udyam", label: "Udyam registration number", placeholder: "UDYAM-GJ-01-0012345", half: true },
  { k: "founded", label: "Year founded", placeholder: "2014", half: true },
  { k: "employees", label: "People employed", placeholder: "45", half: true },
  { k: "website", label: "Website or online catalogue", placeholder: "shaktimotors.in" },
  { k: "contactName", label: "Main contact", required: true, half: true },
  { k: "contactRole", label: "Their role", required: true, placeholder: "Director, quality head…", half: true },
  { k: "phone", label: "Phone (WhatsApp if possible)", required: true, placeholder: "+91 98xxx xxxxx" },
  { k: "makes", label: "What you make", required: true, long: true, placeholder: "BLDC outrunner motors 22xx to 63xx, 300–2600 KV, in-house winding and balancing" },
  { k: "capacity", label: "Total monthly capacity", placeholder: "4,000 motors a month on two shifts" },
  { k: "customers", label: "Main customers or sectors", long: true, placeholder: "Agri-drone makers, two defence integrators, export to UAE" },
];

export function ProfileForm({ initial }: { initial?: SupplierProfile }) {
  const router = useRouter();
  const start = () => Object.fromEntries(PROFILE_FIELDS.map((f) => [f.k, (initial?.[f.k] as string | undefined) ?? ""]));
  const [v, setV] = useState<Record<string, string>>(start);
  const [saved, setSaved] = useState<Record<string, string>>(start);
  const [busy, setBusy] = useState(false);
  useLeaveWarning(PROFILE_FIELDS.some((f) => v[f.k] !== saved[f.k]));
  const [m, setM] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setM(null);
        try {
          await post({ action: "profile", profile: v });
          setSaved(v);
          setM({ ok: true, text: "Saved." });
          router.refresh();
        } catch (err) {
          setM({ ok: false, text: err instanceof Error ? err.message : "Failed." });
        } finally {
          setBusy(false);
        }
      }}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      {PROFILE_FIELDS.map((f) => (
        <label key={f.k} className={cn(lbl, f.half ? "" : "sm:col-span-2")}>
          {f.label}
          {f.required ? null : opt}
          {f.long ? (
            <textarea rows={3} required={f.required} value={v[f.k]} placeholder={f.placeholder} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} className={area} />
          ) : (
            <input required={f.required} value={v[f.k]} placeholder={f.placeholder} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} className={ctl} />
          )}
        </label>
      ))}
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Button type="submit" loading={busy} loadingLabel="Saving">
          Save profile
        </Button>
        <Msg m={m} />
      </div>
    </form>
  );
}

/** The signed acceptance, as the supplier and the team see it. */
export function AgreementRecord({ a }: { a: Agreement }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <Icon name="check" size={18} className="mt-0.5 shrink-0 text-accent" />
      <div>
        <p>
          Version {a.version} accepted by <strong className="font-semibold">{a.name}</strong>, {a.title}
          {a.company ? <>, for {a.company}</> : null}, on {when(a.acceptedAt)}.
        </p>
        {a.initials ? (
          <p className="mt-1 text-fg-muted">
            Signed with the initials <span className="code-text font-semibold text-fg">{a.initials}</span> from {a.email}.
          </p>
        ) : null}
        <p className="mt-1">
          <Link href="/legal/supplier-terms" target="_blank" className="text-accent hover:underline">
            Read the terms
          </Link>
        </p>
      </div>
    </div>
  );
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) + " IST";

/** Initials suggested from a typed name: "Rushabh K Shah" gives "RKS". */
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase())
    .join("")
    .replace(/[^A-Z]/g, "")
    .slice(0, 5);

const POINTS: [string, string][] = [
  [
    "Who we are",
    `Timule is an early-stage startup founded by ${listJoin(COMPANY.founders)}.${COMPANY.incorporated ? "" : " It is not yet incorporated, so until it is, they run Timule in their own names and these terms are with them."}`,
  ],
  ["When we incorporate", "These terms, your orders, documents and records pass to the company. You agree to that now, and we tell you when it happens."],
  ["Raising money", "We may tell investors, lenders and programmes that you supply or are onboarding with us, and show your documents in due diligence, only under confidentiality. Never your prices."],
  ["Naming you", "We may name your company as a Timule supplier in decks, press and on our site. Buyers ordering parts still see only your TMS code. Ask us to stop at any time."],
  ["No promise of orders", "Onboarding is not a commitment to buy. Only an accepted purchase order (TMP) commits us."],
  ["We test at your factory", "Our engineer tests each batch on your floor with our own instruments, picks the units at random and records the tests. Only we apply TM labels and carton seals."],
  ["Quality and honesty", "Build exactly to the sheet, keep records for 5 years, declare origin honestly. Buyers we bring stay with Timule for 24 months."],
];

/**
 * Shown over the whole portal, page blurred behind, until the supplier signs the current terms.
 * They type their name, title, company and initials and tick each statement; the server records all of it.
 */
export function TermsGate({ company, updated }: { company: string; updated: boolean }) {
  const router = useRouter();
  const [v, setV] = useState({ name: "", title: "", company, initials: "" });
  const [ticks, setTicks] = useState<boolean[]>(TERMS_STATEMENTS.map(() => false));
  const [touchedInitials, setTouchedInitials] = useState(false);
  const [busy, setBusy] = useState(false);
  const [m, setM] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  const initials = touchedInitials ? v.initials : initialsOf(v.name);
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="gate-title" className="fixed inset-0 z-[100] overflow-y-auto bg-bg/50 backdrop-blur-md">
      <div className="flex min-h-full items-start justify-center p-4 sm:items-center sm:p-8">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setM(null);
            try {
              await post({ action: "agree", ...v, initials, statements: ticks });
              router.refresh();
            } catch (err) {
              setM({ ok: false, text: err instanceof Error ? err.message : "Failed." });
              setBusy(false);
            }
          }}
          className="w-full max-w-2xl rounded-2xl border border-line bg-bg p-6 shadow-2xl sm:p-8"
        >
          <p className="code-text text-xs uppercase tracking-[0.2em] text-fg-subtle">{updated ? "Our terms were updated" : "Before you start"}</p>
          <h2 id="gate-title" className="mt-2 text-2xl font-semibold tracking-tight">
            Who you are working with
          </h2>
          <p className="mt-2 text-sm text-fg-muted">
            {updated
              ? "We rewrote the supplier terms to say plainly who runs Timule and what happens as we grow. Please read and sign the new version to keep using the portal."
              : "Please read this and sign the supplier terms before you use the portal. It takes a minute, and it means we both know where we stand."}
          </p>

          <dl className="mt-5 space-y-3 rounded-xl border border-line bg-bg-subtle p-4 text-sm">
            {POINTS.map(([k, d]) => (
              <div key={k} className="sm:grid sm:grid-cols-[10rem_1fr] sm:gap-3">
                <dt className="font-semibold">{k}</dt>
                <dd className="text-fg-muted">{d}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm">
            Read the full{" "}
            <Link href="/legal/supplier-terms" target="_blank" className="text-accent hover:underline">
              supplier terms
            </Link>{" "}
            and{" "}
            <Link href="/legal/privacy" target="_blank" className="text-accent hover:underline">
              privacy notice
            </Link>{" "}
            (they open in a new tab).
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={lbl}>
              Your full name
              <input required minLength={2} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className={ctl} autoComplete="name" />
            </label>
            <label className={lbl}>
              Your title
              <input required minLength={2} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} className={ctl} placeholder="Director" autoComplete="organization-title" />
            </label>
            <label className={lbl}>
              Company name
              <input required minLength={2} value={v.company} onChange={(e) => setV({ ...v, company: e.target.value })} className={ctl} autoComplete="organization" />
            </label>
            <label className={lbl}>
              Your initials, as your signature
              <input
                required
                value={initials}
                onChange={(e) => {
                  setTouchedInitials(true);
                  setV({ ...v, initials: e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5) });
                }}
                className={cn(ctl, "code-text uppercase tracking-widest")}
                placeholder="RS"
              />
            </label>
          </div>

          <fieldset className="mt-5 space-y-3">
            <legend className="sr-only">Statements to accept</legend>
            {TERMS_STATEMENTS.map((t, i) => (
              <label key={i} className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  required
                  checked={ticks[i]}
                  onChange={(e) => setTicks(ticks.map((x, j) => (j === i ? e.target.checked : x)))}
                  className="mt-0.5 size-4 shrink-0 accent-accent"
                />
                <span className="text-fg-muted">{t}</span>
              </label>
            ))}
          </fieldset>

          <p className="mt-5 text-xs text-fg-subtle">
            Your typed name, initials and ticks are your electronic signature. We record them with the date, time, your Google account and internet address, and show the record in your portal.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <Button type="submit" loading={busy} loadingLabel="Signing">
              Accept and sign
            </Button>
            <SignOut who="supplier" label="Not now, sign out" />
          </div>
          <div className="mt-3">
            <Msg m={m} />
          </div>
        </form>
      </div>
    </div>
  );
}

/** Product types a supplier can pick, by name only, several at once. */
function TypeChips({ types, value, onChange }: { types: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {types.map((t) => {
        const on = value.includes(t);
        return (
          <button
            key={t}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== t) : [...value, t])}
            className={cn(
              "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors",
              on ? "border-accent bg-accent text-bg" : "border-line text-fg-muted hover:border-line-strong hover:text-fg",
            )}
          >
            {on ? <Icon name="check" size={14} /> : null}
            {t}
          </button>
        );
      })}
    </div>
  );
}

/** Submit any item on the checklist: the fields for that kind, files and a note. */
export function SubmitForm({ sid, initialKind, requests, types }: { sid: string; initialKind?: string; requests: TeamRequest[]; types: string[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [pick, setPick] = useState("");
  const [pickQty, setPickQty] = useState("");
  const start = (kindOf(initialKind ?? "")?.id ?? "registration") as SubmissionKind;
  const [kind, setKind] = useState<SubmissionKind>(start);
  const [title, setTitle] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<PortalFile[]>([]);
  const [note, setNote] = useState("");
  const [requestId, setRequestId] = useState("");
  const [busy, setBusy] = useState(false);
  const [m, setM] = useState<{ ok: boolean; text: string } | null>(null);
  const def = kindOf(kind)!;
  const open = requests.filter((r) => r.status === "open");
  useLeaveWarning(files.length > 0 || !!title || !!note || picked.length > 0 || Object.values(fields).some(Boolean));

  const reset = (k: SubmissionKind) => {
    setKind(k);
    setFields({});
    setTitle("");
    setM(null);
  };

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setM(null);
        try {
          const d = await post({ action: "submit", kind, title, products: picked, fields, files, note, requestId });
          setM({ ok: true, text: `Submitted as ${d.ref}. The Timule team will review it.` });
          setFields({});
          setFiles([]);
          setTitle("");
          setNote("");
          setPicked([]);
          setRequestId("");
          router.refresh();
        } catch (err) {
          setM({ ok: false, text: err instanceof Error ? err.message : "Failed." });
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-6"
    >
      <fieldset>
        <legend className="text-sm font-medium">What are you submitting?</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SUBMISSION_KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={k.id === kind}
              onClick={() => reset(k.id)}
              className={cn(
                "min-h-11 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                k.id === kind ? "border-accent bg-accent/10 font-medium" : "border-line text-fg-muted hover:border-line-strong hover:text-fg",
              )}
            >
              {k.short}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-fg-muted">{def.hint}</p>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className={lbl}>
          Title{opt}
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === "product" ? "Our drone motors and ESCs" : def.label} className={ctl} />
        </label>
        <div className="sm:col-span-2">
          <p className={lbl}>
            {kind === "product" ? "Which products are these?" : "Which products is it for?"}
            {kind === "product" ? <span className="font-normal text-fg-subtle"> (pick all that apply)</span> : opt}
          </p>
          <TypeChips types={types} value={picked} onChange={setPicked} />
          {picked.length ? <p className="mt-2 text-xs text-fg-subtle">{picked.length} selected. We match each one to its TM code for you.</p> : null}
        </div>
        {fieldsOf(kind).map((f) => (
          <label key={`${kind}-${f.id}`} className={cn(lbl, f.long ? "sm:col-span-2" : "")}>
            {f.label}
            {f.required ? null : opt}
            {f.hint ? <span className="block text-xs font-normal text-fg-subtle">{f.hint}</span> : null}
            {kind === "sample" && f.id === "items" ? (
              <span className="mt-1.5 flex flex-wrap items-center gap-2 font-normal">
                <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Product to add" className={cn(ctl, "mt-0 min-w-0 flex-1")}>
                  <option value="">Choose a product…</option>
                  {types.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <input value={pickQty} onChange={(e) => setPickQty(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" placeholder="Qty" aria-label="Quantity" className={cn(ctl, "mt-0 w-24")} />
                <Button
                  variant="secondary"
                  disabled={!pick || !pickQty}
                  onClick={() => {
                    const line = `${pick} × ${pickQty}`;
                    setFields((s) => ({ ...s, items: s.items ? `${s.items.trimEnd()}\n${line}` : line }));
                    setPick("");
                    setPickQty("");
                  }}
                >
                  Add
                </Button>
              </span>
            ) : null}
            {f.long ? (
              <textarea rows={4} required={f.required} value={fields[f.id] ?? ""} placeholder={f.placeholder} onChange={(e) => setFields({ ...fields, [f.id]: e.target.value })} className={area} />
            ) : (
              <input required={f.required} value={fields[f.id] ?? ""} placeholder={f.placeholder} onChange={(e) => setFields({ ...fields, [f.id]: e.target.value })} className={ctl} />
            )}
          </label>
        ))}
      </div>

      <div>
        <p className="text-sm font-medium">
          Files
          {def.minFiles === 0 ? opt : <span className="font-normal text-fg-subtle"> ({def.minFiles === 1 ? "at least 1" : `at least ${def.minFiles}`})</span>}
        </p>
        <p className="text-xs text-fg-subtle">{def.files}</p>
        <Uploader
          folder={`vault/${sid}`}
          accept={VAULT_FILE.accept}
          types={VAULT_FILE.types}
          maxBytes={VAULT_FILE.maxBytes}
          maxFiles={VAULT_FILE.maxFiles}
          files={files}
          onChange={setFiles}
          preview={fileHref}
          label="Choose photos and files"
          hint={`Select many at once from your phone or computer, or drop them here. Photos, videos (up to ${VAULT_FILE.maxBytes / 1024 / 1024} MB) and PDFs, up to ${VAULT_FILE.maxFiles} files.`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className={cn(lbl, open.length ? "" : "sm:col-span-2")}>
          Note to the Timule team{opt}
          <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={area} />
        </label>
        {open.length ? (
          <label className={lbl}>
            This answers a request{opt}
            <select value={requestId} onChange={(e) => setRequestId(e.target.value)} className={ctl}>
              <option value="">No</option>
              {open.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" loading={busy} loadingLabel="Submitting">
          Submit {def.short.toLowerCase()}
        </Button>
        <Msg m={m} />
      </div>
    </form>
  );
}

export function WithdrawButton({ id, code }: { id: string; code: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!window.confirm(`Withdraw ${code}? You can submit it again afterwards.`)) return;
        setBusy(true);
        try {
          await post({ action: "withdraw", id });
          router.refresh();
        } catch (e) {
          window.alert(e instanceof Error ? e.message : "Failed.");
        } finally {
          setBusy(false);
        }
      }}
      className="text-sm text-fg-muted hover:text-danger hover:underline disabled:opacity-50"
    >
      {busy ? "Withdrawing…" : "Withdraw"}
    </button>
  );
}
