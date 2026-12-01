import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Container, SectionHeading } from "@/components/ui/Layout";

/** How every order batch is tested before it ships. One source for the wording used across the site. */
export const BATCH_TITLE = "Our rule: every batch tested at the factory, by us. Only parts that pass every grade ship.";
export const BATCH_LINE =
  "From our first order, our own engineer tests every batch on the maker's floor, with Timule's calibrated instruments, against the acceptance bands on the part's build sheet. Only units that pass get a Timule label and ship, straight from the maker in cartons we seal. No batch has shipped yet: each test will appear in the live verification log the day it is done.";

const STEPS = [
  {
    title: "Every unit, on their floor",
    body: "Our engineer runs the quick checks on each unit at the maker's factory, logged by serial number: KV and resistance for motors, power-on and function tests for electronics.",
  },
  {
    title: "Units we pick",
    body: "We choose units at random from the finished batch for the full tests, on video, and compare them with the batch before. The maker never picks what we test.",
  },
  {
    title: "Graded, not averaged",
    body: "Only parts inside every band get a serialised, tamper-evident Timule label. The rest stay with the maker. We re-check labelled stock without notice.",
  },
  {
    title: "On paper",
    body: "Each delivery carries its batch number, test results and origin declarations, filed under the same TM code.",
  },
];

/** Full section with the four steps. */
export function BatchTesting({ className = "border-t border-line py-20 sm:py-28" }: { className?: string }) {
  return (
    <section aria-labelledby="batch-title" className={className}>
      <Container>
        <SectionHeading id="batch-title" title={BATCH_TITLE} lead={BATCH_LINE} />
        <ol className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-xl border border-line p-6">
              <p className="code-text text-xs text-accent">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-2 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-fg-muted">{s.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-sm">
          <Link href="/evidence#log" className="text-accent hover:underline">
            See every check in the live verification log
          </Link>
        </p>
      </Container>
    </section>
  );
}

/** One-line strip for listing pages. */
export function BatchTestingStrip() {
  return (
    <p className="flex items-start gap-3 rounded-xl border border-line bg-bg-subtle px-4 py-3 text-sm text-fg-muted">
      <Icon name="check" size={18} className="mt-0.5 shrink-0 text-accent" />
      <span>
        <span className="font-medium text-fg">Tested at the maker&apos;s factory, by us, from the first order.</span> Our engineer checks every batch against the
        part&apos;s build sheet on the maker&apos;s floor, and only labelled parts that pass every band will reach you.{" "}
        <Link href="/methodology#batch" className="text-accent hover:underline">
          How we test
        </Link>
      </span>
    </p>
  );
}
