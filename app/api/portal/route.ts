import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { supplierFrom } from "@/lib/auth";
import { SITE } from "@/lib/config";
import { AGREEMENT_VERSION, KIND_IDS, TERMS_STATEMENTS, fieldsOf, kindOf, type Agreement, type SubmissionKind, type SupplierProfile } from "@/lib/portal";
import { createSubmission, eraseFiles, vaultFiles, getAccount, getSubmissions, removeSubmission, saveAccount, settleStatus } from "@/lib/portal-server";
import { guard, readJson, text } from "@/lib/security";
import { clientIp, storeSubmission } from "@/lib/submissions";
import { getCategories } from "@/lib/content";

export const runtime = "nodejs";

const err = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

/** Everything a signed-in supplier can do: save the profile, accept the terms, submit, withdraw. */
export async function POST(req: Request) {
  const blocked = guard(req, { key: "portal", limit: 40, maxBytes: 64 * 1024 });
  if (blocked) return blocked;
  const session = await supplierFrom(req);
  if (!session) return err("Your session has ended. Sign in again.", 403);
  const account = await getAccount(session.sid);
  if (!account || (!account.emails.includes(session.email) && !session.via)) return err("This account is no longer active.", 403);
  if (account.status === "paused") return err("Your account is paused. Write to the Timule team.", 403);
  const body = await readJson(req, 64 * 1024);
  if (!body) return err("The request could not be read.");
  const by = session.via ? `team:${session.via}` : session.email;

  if (body.action === "profile") {
    const p = (body.profile ?? {}) as Record<string, unknown>;
    const s = (k: keyof SupplierProfile, max = 300) => text(p[k], max).trim();
    const profile: SupplierProfile = {
      legalName: s("legalName", 200),
      tradeName: s("tradeName", 200),
      address: s("address", 600),
      city: s("city", 120),
      state: s("state", 120),
      gstin: s("gstin", 20).toUpperCase(),
      udyam: s("udyam", 40).toUpperCase(),
      founded: s("founded", 10),
      employees: s("employees", 20),
      website: s("website", 300),
      contactName: s("contactName", 120),
      contactRole: s("contactRole", 120),
      phone: s("phone", 40),
      makes: s("makes", 2000),
      capacity: s("capacity", 300),
      customers: s("customers", 1000),
    };
    const missing = (["legalName", "address", "city", "state", "gstin", "contactName", "contactRole", "phone", "makes"] as const).filter((k) => profile[k].length < 2);
    if (missing.length) return err("Fill in every field marked required.", 422);
    if (profile.gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(profile.gstin)) return err("That GSTIN does not look right: 15 characters, like 24ABCDE1234F1Z5.", 422);
    const next = await saveAccount({ ...account, profile }, by, "Company profile saved");
    await settleStatus(next, by);
    revalidatePath("/supplier");
    return NextResponse.json({ ok: true });
  }

  if (body.action === "agree") {
    // Only the supplier can accept the terms: a team member viewing the portal for them cannot.
    if (session.via) return err("Only the supplier can accept the terms, from their own Google sign-in.", 403);
    const name = text(body.name, 120).trim();
    const title = text(body.title, 120).trim();
    const company = text(body.company, 200).trim();
    const initials = text(body.initials, 10).trim().toUpperCase();
    const ticks = Array.isArray(body.statements) ? body.statements : [];
    if (name.length < 2 || title.length < 2 || company.length < 2) return err("Type your full name, title and company name.", 422);
    if (!/^[A-Z]{1,5}$/.test(initials) || initials[0] !== name[0]?.toUpperCase()) return err("Type your initials, starting with the first letter of your name.", 422);
    if (ticks.length !== TERMS_STATEMENTS.length || !ticks.every((t) => t === true)) return err("Tick every statement to accept the terms.", 422);
    const agreement: Agreement = {
      version: AGREEMENT_VERSION,
      acceptedAt: new Date().toISOString(),
      name,
      title,
      company,
      initials,
      email: session.email,
      ip: clientIp(req),
      statements: [...TERMS_STATEMENTS],
    };
    const next = await saveAccount({ ...account, agreement }, by, `Supplier terms ${AGREEMENT_VERSION} accepted and signed "${initials}" by ${name}, ${title}, for ${company}`);
    await settleStatus(next, by);
    // Tell the team by email. A failure here never loses the acceptance.
    try {
      await storeSubmission({
        kind: "portal",
        reference: account.code,
        data: {
          subject: `${company}: supplier terms ${AGREEMENT_VERSION} signed`,
          supplier: `${account.code} ${account.company}`,
          what: `Signed "${initials}" by ${name}, ${title}, for ${company}`,
          by: session.email,
          review: `${SITE.url}/team/suppliers/${account.id}`,
        },
      });
    } catch (e) {
      console.error("[portal] notify failed", e);
    }
    revalidatePath("/supplier");
    return NextResponse.json({ ok: true });
  }

  if (body.action === "submit") {
    const kind = text(body.kind, 20) as SubmissionKind;
    const def = kindOf(kind);
    if (!def || !KIND_IDS.includes(kind)) return err("Choose what you are submitting.");
    const files = vaultFiles(body.files, account.id);
    if (!files) return err("Upload the files again.");
    if (files.length < def.minFiles) return err(def.minFiles === 1 ? "Upload at least one file." : `Upload at least ${def.minFiles} files.`, 422);
    const raw = (body.fields ?? {}) as Record<string, unknown>;
    const fields: Record<string, string> = {};
    for (const f of fieldsOf(kind)) {
      const v = text(raw[f.id], f.long ? 3000 : 300).trim();
      if (f.required && !v) return err(`Fill in "${f.label}".`, 422);
      if (v) fields[f.id] = v;
    }
    const title = text(body.title, 160).trim() || def.label;
    const partCode = text(body.partCode, 60).trim().toUpperCase();
    if (partCode && !/^TM-[A-Z]{3}(-[A-Z0-9]+)+$/.test(partCode)) return err("A TM code looks like TM-MOT-2807-1300.", 422);
    // Product types by name, from the list the form offers.
    const known = new Set(getCategories().map((c) => c.name));
    const products = [...new Set((Array.isArray(body.products) ? body.products : []).map((v: unknown) => text(v, 80)).filter((v: string) => known.has(v)))].slice(0, 20) as string[];
    if (kind === "product" && !products.length) return err("Tick at least one product type.", 422);
    const requestId = text(body.requestId, 20);
    const sub = await createSubmission({
      supplierId: account.id,
      supplierCode: account.code,
      kind,
      title,
      ...(partCode ? { partCode } : {}),
      ...(products.length ? { products } : {}),
      fields,
      files,
      ...(text(body.note, 2000).trim() ? { note: text(body.note, 2000).trim() } : {}),
      ...(account.requests.some((r) => r.id === requestId) ? { requestId } : {}),
      by,
    });
    await settleStatus(await saveAccount(account, by, `${sub.ref} submitted: ${def.label}, ${title}`), by);
    // Tell the team by email. A failure here never loses the submission.
    try {
      await storeSubmission({
        kind: "portal",
        reference: sub.ref,
        data: { subject: `${account.code} ${account.company}: ${def.label}`, supplier: `${account.code} ${account.company}`, what: `${def.label}: ${title}${products.length ? ` (${products.join(", ")})` : ""}`, files: String(files.length), by, review: `${SITE.url}/team/suppliers/${account.id}` },
      });
    } catch (e) {
      console.error("[portal] notify failed", e);
    }
    revalidatePath("/supplier");
    return NextResponse.json({ ok: true, ref: sub.ref });
  }

  if (body.action === "withdraw") {
    const id = text(body.id, 20);
    const sub = (await getSubmissions()).find((s) => s.id === id && s.supplierId === account.id);
    if (!sub) return err("Not found.", 404);
    if (sub.status !== "submitted") return err("Only submissions still waiting for review can be withdrawn.", 409);
    await removeSubmission(sub.id);
    await eraseFiles(sub.files.map((f) => f.url));
    await saveAccount(account, by, `${sub.ref} withdrawn`);
    revalidatePath("/supplier");
    return NextResponse.json({ ok: true });
  }

  return err("Unknown action.");
}
