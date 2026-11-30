import { NextResponse } from "next/server";
import { list, put } from "@vercel/blob";
import { adminSecret, authConfigured, safeEqual } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 300;

/**
 * One-time copy from the old public Blob store to the private store. Remove after the move.
 * Only callable with the admin key. Files keep their paths; records lose their random suffix
 * (the private store needs none) and every old file address inside them is rewritten.
 * Never overwrites anything already in the private store, so it is safe to run twice.
 */
export async function POST(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  if (!authConfigured() || !safeEqual(auth, `Bearer ${adminSecret()}`)) return new NextResponse("Not found", { status: 404 });
  const from = process.env.BLOB_READ_WRITE_TOKEN;
  const to = process.env.PRIVATE_BLOB_READ_WRITE_TOKEN;
  if (!from || !to) return NextResponse.json({ ok: false, error: "Both stores must be connected." }, { status: 503 });

  type B = Awaited<ReturnType<typeof list>>["blobs"][number];
  const all: B[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ token: from, limit: 1000, cursor });
    all.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  const isRecord = (p: string) => /^[a-z]+\/[^/]+\.json$/.test(p) && !/^(vault|certificates|complaints)\//.test(p);
  const files = all.filter((b) => !isRecord(b.pathname));
  const records = all.filter((b) => isRecord(b.pathname));

  const report = { files: 0, records: 0, skipped: 0, failed: [] as string[] };
  const moved = new Map<string, string>();
  const exists = (e: unknown) => /already exists|exist/i.test(e instanceof Error ? e.message : String(e));

  for (const b of files) {
    try {
      const res = await fetch(b.url);
      if (!res.ok) throw new Error(`read ${res.status}`);
      const body = await res.arrayBuffer();
      const out = await put(b.pathname, body, {
        access: "private",
        token: to,
        addRandomSuffix: false,
        allowOverwrite: false,
        contentType: res.headers.get("content-type") ?? undefined,
      });
      moved.set(b.url, out.url);
      report.files++;
    } catch (e) {
      if (exists(e)) {
        report.skipped++;
        // Still map it, so records point at the private copy.
        const host = new URL((await list({ token: to, prefix: b.pathname, limit: 1 })).blobs[0]?.url ?? "http://x").host;
        if (host !== "x") moved.set(b.url, `https://${host}/${b.pathname}`);
      } else report.failed.push(`${b.pathname}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  // Newest copy of each record only.
  const newest = new Map<string, B>();
  for (const b of records) {
    const key = b.pathname.replace(/-[A-Za-z0-9]{20,}(?=\.json$)/, "");
    const prev = newest.get(key);
    if (!prev || new Date(b.uploadedAt) > new Date(prev.uploadedAt)) newest.set(key, b);
  }
  for (const [key, b] of newest) {
    try {
      const res = await fetch(b.url, { cache: "no-store" });
      if (!res.ok) throw new Error(`read ${res.status}`);
      let text = await res.text();
      for (const [a, z] of moved) text = text.split(a).join(z);
      await put(key, text, { access: "private", token: to, addRandomSuffix: false, allowOverwrite: false, contentType: "application/json" });
      report.records++;
    } catch (e) {
      if (exists(e)) report.skipped++;
      else report.failed.push(`${key}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return NextResponse.json({ ok: report.failed.length === 0, total: all.length, ...report }, { headers: { "Cache-Control": "no-store" } });
}
