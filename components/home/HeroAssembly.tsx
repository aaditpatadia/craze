import Link from "next/link";

/**
 * Home page hero: an animated scene of Timule parts at work.
 *  - A robot arm (Timule joint actuators) builds a quadcopter from Timule parts:
 *    frame, motors, ESCs, flight controller, GNSS, propellers. The batch is tested, then it flies.
 *  - An AGV on Timule drive wheels brings the parts in.
 *  - A server rack beside it runs on Timule fans, power supplies and liquid cooling.
 * Pure SVG and CSS: no JavaScript, no download, and it scales to any width. The base styles are the
 * finished scene, so with reduced motion (or before CSS loads) visitors see the drone fully built.
 */

const LOOP = 14; // seconds per cycle

/** Drone geometry (top view on an assembly pad). */
const C = { x: 380, y: 330 };
const ARM = { dx: 112, dy: 78 };
const TIPS = [
  { x: C.x - ARM.dx, y: C.y - ARM.dy },
  { x: C.x + ARM.dx, y: C.y - ARM.dy },
  { x: C.x + ARM.dx, y: C.y + ARM.dy },
  { x: C.x - ARM.dx, y: C.y + ARM.dy },
];

/** When each step lands, as a share of the loop (0–100). */
const STEP = { frame: 4, motors: [12, 16, 20, 24], escs: 30, fc: 37, gnss: 42, props: 48, test: 56, lift: 68, out: 92 };

/** Keyframes for a part that drops into place at `at`% and stays until the scene resets. */
const placeIn = (name: string, at: number, from = "translateY(-34px)") => `
@keyframes ${name} {
  0%, ${at}% { opacity: 0; transform: ${from}; }
  ${at + 4}%, ${STEP.out}% { opacity: 1; transform: none; }
  ${STEP.out + 5}%, 100% { opacity: 0; transform: none; }
}`;

/** A label that appears with its part and fades before take-off. */
const labelIn = (name: string, at: number) => `
@keyframes ${name} {
  0%, ${at + 2}% { opacity: 0; }
  ${at + 6}%, ${STEP.lift - 2}% { opacity: 1; }
  ${STEP.lift + 2}%, 100% { opacity: 0; }
}`;

/** A caption shown from `a`% to `b`%. */
const captionIn = (name: string, a: number, b: number) => `
@keyframes ${name} {
  0%, ${a}% { opacity: 0; transform: translateY(6px); }
  ${a + 2}%, ${b - 1}% { opacity: 1; transform: none; }
  ${b + 1}%, 100% { opacity: 0; transform: none; }
}`;

const CAPTIONS: { text: string; a: number; b: number }[] = [
  { text: "1  Frame", a: STEP.frame - 2, b: 11 },
  { text: "2  BLDC motors", a: 11, b: 29 },
  { text: "3  ESCs", a: 29, b: 36 },
  { text: "4  Flight controller and GNSS", a: 36, b: 47 },
  { text: "5  Propellers", a: 47, b: 55 },
  { text: "6  Batch tested against the build sheet", a: 55, b: 67 },
  { text: "7  Cleared to fly", a: 67, b: 93 },
];

const css = `
.ha .anim, .ha .spin, .ha .spin-slow { transform-box: fill-box; transform-origin: center; }
.ha .anim { animation-duration: ${LOOP}s; animation-iteration-count: infinite; animation-timing-function: cubic-bezier(.2,.7,.2,1); animation-fill-mode: both; }
.ha .lbl { font: 600 13px ui-monospace, 'JetBrains Mono', Menlo, monospace; fill: var(--accent); paint-order: stroke; stroke: var(--bg); stroke-width: 4px; stroke-linejoin: round; }
.ha .lbl-dim { font: 500 12px ui-sans-serif, system-ui, sans-serif; fill: var(--fg-subtle); }
.ha a:hover .lbl, .ha a:focus .lbl { text-decoration: underline; }
.ha .cap { font: 600 20px ui-sans-serif, system-ui, sans-serif; fill: var(--fg); }
.ha .spin { animation: ha-spin .28s linear infinite; }
.ha .spin-slow { animation: ha-spin 1.1s linear infinite; }
.ha .blink { animation: ha-blink 1.6s steps(2) infinite; }
.ha .flow { stroke-dasharray: 6 8; animation: ha-flow 1.2s linear infinite; }
@keyframes ha-spin { to { transform: rotate(360deg); } }
@keyframes ha-blink { 50% { opacity: .25; } }
@keyframes ha-flow { to { stroke-dashoffset: -28; } }

${placeIn("ha-frame", STEP.frame, "translateY(-60px)")}
${STEP.motors.map((t, i) => placeIn(`ha-mot${i}`, t)).join("\n")}
${placeIn("ha-esc", STEP.escs, "scale(.4)")}
${placeIn("ha-fc", STEP.fc)}
${placeIn("ha-gnss", STEP.gnss)}
${placeIn("ha-props", STEP.props, "scale(.3)")}
${labelIn("ha-l-frame", STEP.frame)}
${labelIn("ha-l-mot", STEP.motors[0]!)}
${labelIn("ha-l-esc", STEP.escs)}
${labelIn("ha-l-fc", STEP.fc)}
${labelIn("ha-l-gnss", STEP.gnss)}
${labelIn("ha-l-prop", STEP.props)}
${CAPTIONS.map((c, i) => captionIn(`ha-c${i}`, c.a, c.b)).join("\n")}

/* The whole drone lifts off and hovers, then the scene resets. */
@keyframes ha-lift {
  0%, ${STEP.lift}% { transform: none; }
  ${STEP.lift + 7}% { transform: translateY(-78px) scale(1.06); }
  ${STEP.lift + 12}% { transform: translateY(-70px) scale(1.06); }
  ${STEP.lift + 17}% { transform: translateY(-80px) scale(1.06); }
  ${STEP.out}%, 100% { transform: translateY(-74px) scale(1.06); }
}
@keyframes ha-shadow {
  0%, ${STEP.lift}% { transform: none; opacity: .5; }
  ${STEP.lift + 7}%, ${STEP.out}% { transform: scale(.7); opacity: .22; }
  100% { transform: scale(.7); opacity: 0; }
}
/* Test scan sweeps across the finished drone. */
@keyframes ha-scan {
  0%, ${STEP.test}% { opacity: 0; transform: translateX(-170px); }
  ${STEP.test + 1}% { opacity: .9; transform: translateX(-170px); }
  ${STEP.test + 8}% { opacity: .9; transform: translateX(170px); }
  ${STEP.test + 9}%, 100% { opacity: 0; transform: translateX(170px); }
}
@keyframes ha-pass {
  0%, ${STEP.test + 8}% { opacity: 0; transform: scale(.6); }
  ${STEP.test + 10}%, ${STEP.out}% { opacity: 1; transform: none; }
  ${STEP.out + 4}%, 100% { opacity: 0; }
}
/* The robot arm works while parts go on, then rests. */
@keyframes ha-shoulder {
  0%, 6% { transform: rotate(-4deg); }
  12% { transform: rotate(-16deg); } 16% { transform: rotate(-6deg); } 20% { transform: rotate(-18deg); }
  24% { transform: rotate(-8deg); } 30% { transform: rotate(-14deg); } 37% { transform: rotate(-10deg); }
  42% { transform: rotate(-15deg); } 48% { transform: rotate(-9deg); }
  54%, 100% { transform: rotate(-30deg); }
}
@keyframes ha-elbow {
  0%, 6% { transform: rotate(10deg); }
  12% { transform: rotate(30deg); } 16% { transform: rotate(14deg); } 20% { transform: rotate(34deg); }
  24% { transform: rotate(18deg); } 30% { transform: rotate(26deg); } 37% { transform: rotate(20deg); }
  42% { transform: rotate(28deg); } 48% { transform: rotate(22deg); }
  54%, 100% { transform: rotate(55deg); }
}
/* The AGV brings a tray of parts from the rack side and goes back. */
@keyframes ha-agv {
  0% { transform: translateX(250px); }
  14%, 46% { transform: translateX(0); }
  62%, 100% { transform: translateX(250px); }
}

.ha .frame { animation-name: ha-frame; }
${STEP.motors.map((_, i) => `.ha .mot${i} { animation-name: ha-mot${i}; }`).join("\n")}
.ha .esc { animation-name: ha-esc; }
.ha .fc { animation-name: ha-fc; }
.ha .gnss { animation-name: ha-gnss; }
.ha .props { animation-name: ha-props; }
.ha .l-frame { animation-name: ha-l-frame; } .ha .l-mot { animation-name: ha-l-mot; } .ha .l-esc { animation-name: ha-l-esc; }
.ha .l-fc { animation-name: ha-l-fc; } .ha .l-gnss { animation-name: ha-l-gnss; } .ha .l-prop { animation-name: ha-l-prop; }
.ha .lift { animation-name: ha-lift; animation-timing-function: ease-in-out; }
.ha .shadow { animation-name: ha-shadow; }
.ha .scan { animation-name: ha-scan; animation-timing-function: linear; }
.ha .pass { animation-name: ha-pass; }
.ha .shoulder { transform-box: view-box; transform-origin: 118px 418px; animation-name: ha-shoulder; animation-timing-function: ease-in-out; }
.ha .elbow { transform-box: view-box; transform-origin: 208px 300px; animation-name: ha-elbow; animation-timing-function: ease-in-out; }
.ha .agv { animation-name: ha-agv; animation-timing-function: ease-in-out; }
${CAPTIONS.map((_, i) => `.ha .c${i} { animation-name: ha-c${i}; }`).join("\n")}
.ha .cap-static { display: none; }

/* Small screens: part codes would be unreadable, so they hide; the captions carry the story. */
@media (max-width: 640px) { .ha .codes { display: none; } }

/* Reduced motion: the finished scene, still. */
@media (prefers-reduced-motion: reduce) {
  .ha .anim, .ha .spin, .ha .spin-slow, .ha .blink, .ha .flow { animation: none !important; }
  .ha .caps { display: none; }
  .ha .cap-static { display: inline; }
  .ha .pass { opacity: 1; }
  .ha .scan { opacity: 0; }
}
`;

function Prop({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="52" fill="var(--accent)" opacity=".07" />
      <g className="spin">
        <rect x="-50" y="-4" width="100" height="8" rx="4" fill="var(--fg)" opacity=".55" />
        <rect x="-4" y="-50" width="8" height="100" rx="4" fill="var(--fg)" opacity=".18" />
      </g>
    </g>
  );
}

function Motor({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="19" fill="var(--bg-elev)" stroke="var(--fg)" strokeWidth="2.5" />
      <circle r="12" fill="none" stroke="var(--fg-subtle)" strokeWidth="1.5" />
      <g className="spin-slow">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <rect key={a} x="-1.5" y="-12" width="3" height="7" fill="#C2783C" transform={`rotate(${a})`} />
        ))}
      </g>
      <circle r="4" fill="var(--fg)" />
    </g>
  );
}

function Fan({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="13" fill="none" stroke="var(--fg-subtle)" strokeWidth="1.5" />
      <g className="spin">
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d="M0 0 C 4 -4, 6 -9, 2 -11 L -2 -2 Z" fill="var(--fg-muted)" transform={`rotate(${a})`} />
        ))}
      </g>
      <circle r="2.5" fill="var(--fg)" />
    </g>
  );
}

function Code({ href, x, y, children, anchor = "start", cls }: { href: string; x: number; y: number; children: string; anchor?: "start" | "middle" | "end"; cls?: string }) {
  return (
    <a href={href} className={cls}>
      <text x={x} y={y} textAnchor={anchor} className="lbl">
        {children}
      </text>
    </a>
  );
}

export function HeroAssembly() {
  return (
    <figure className="m-0">
      <svg
        viewBox="0 0 860 600"
        className="ha block h-auto w-full"
        role="img"
        aria-labelledby="ha-title ha-desc"
      >
        <title id="ha-title">Timule parts at work</title>
        <desc id="ha-desc">
          A robot arm driven by Timule joint actuators assembles a quadcopter from Timule parts: carbon frame, four BLDC motors, ESCs, flight controller, GNSS
          module and folding propellers. The batch is tested and the drone takes off. A warehouse robot on Timule drive wheels delivers the parts, and a server
          rack beside it runs on Timule server fans, power supplies and liquid cooling.
        </desc>
        <style>{css}</style>

        {/* Floor and assembly pad */}
        <line x1="20" y1="520" x2="840" y2="520" stroke="var(--line-strong)" strokeWidth="2" />
        <ellipse cx={C.x} cy={C.y + 130} rx="170" ry="26" fill="var(--bg-subtle)" stroke="var(--line)" />
        <ellipse className="anim shadow" cx={C.x} cy={C.y + 130} rx="120" ry="14" fill="var(--fg)" opacity=".5" />

        {/* ── Data center rack (right) ── */}
        <g transform="translate(60 0)">
          <rect x="612" y="150" width="150" height="370" rx="6" fill="var(--bg-elev)" stroke="var(--fg)" strokeWidth="2" />
          {/* coolant loop: cold plates on the AI servers */}
          <path className="flow" d="M770 175 V 505" stroke="#3B82F6" strokeWidth="3" fill="none" />
          <path className="flow" d="M604 505 V 175" stroke="#EF6B4A" strokeWidth="3" fill="none" />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const y = 162 + i * 58;
            return (
              <g key={i}>
                <rect x="622" y={y} width="130" height="48" rx="3" fill="var(--bg-subtle)" stroke="var(--line-strong)" />
                {i < 4 ? (
                  <>
                    <Fan x={642} y={y + 24} />
                    <Fan x={672} y={y + 24} />
                    <rect x="694" y={y + 14} width="22" height="20" rx="2" fill="#C2783C" opacity=".85" />
                    <circle className="blink" cx="738" cy={y + 16} r="3" fill="#22C55E" style={{ animationDelay: `${i * 0.3}s` }} />
                    <circle cx="738" cy={y + 30} r="3" fill="var(--accent)" />
                  </>
                ) : (
                  <>
                    <rect x="632" y={y + 12} width="54" height="24" rx="2" fill="var(--fg-subtle)" opacity=".35" />
                    <rect x="692" y={y + 12} width="54" height="24" rx="2" fill="var(--fg-subtle)" opacity=".35" />
                    <circle className="blink" cx="738" cy={y + 24} r="3" fill="#22C55E" style={{ animationDelay: `${i * 0.4}s` }} />
                  </>
                )}
              </g>
            );
          })}
          <text x="687" y="140" textAnchor="middle" className="lbl-dim">
            Data center
          </text>
          <g className="codes">
            <Code href="/parts/tm-fan-8056-12" x={612} y={62}>
              TM-FAN-8056-12
            </Code>
            <Code href="/parts/tm-psu-2400-crps" x={612} y={82}>
              TM-PSU-2400-CRPS
            </Code>
            <Code href="/parts/tm-cpl-g1-skv" x={612} y={102}>
              TM-CPL-G1-SKV
            </Code>
          </g>
        </g>

        {/* ── AGV delivering parts (bottom) ── */}
        <g className="anim agv">
          <rect x="180" y="470" width="120" height="34" rx="6" fill="var(--fg)" />
          <rect x="196" y="446" width="56" height="24" rx="3" fill="#C2783C" />
          <rect x="256" y="452" width="30" height="18" rx="3" fill="var(--fg-subtle)" />
          <circle cx="204" cy="508" r="11" fill="var(--bg)" stroke="var(--fg)" strokeWidth="3" />
          <circle cx="276" cy="508" r="11" fill="var(--bg)" stroke="var(--fg)" strokeWidth="3" />
          <circle cx="290" cy="482" r="3" fill="#22C55E" className="blink" />
          <g className="codes">
            <Code href="/parts/tm-whl-150-48" x={240} y={546} anchor="middle">
              TM-WHL-150-48
            </Code>
          </g>
        </g>

        {/* ── Robot arm (left) ── */}
        <g>
          <rect x="78" y="470" width="80" height="50" rx="6" fill="var(--fg)" />
          <rect x="100" y="420" width="36" height="54" rx="4" fill="var(--fg)" opacity=".85" />
          <g className="anim shoulder">
            <line x1="118" y1="418" x2="208" y2="300" stroke="var(--fg-muted)" strokeWidth="20" strokeLinecap="round" />
            <circle cx="118" cy="418" r="15" fill="var(--accent)" />
            <circle cx="118" cy="418" r="6" fill="var(--bg)" />
            <g className="anim elbow">
              <line x1="208" y1="300" x2="291" y2="344" stroke="var(--fg-muted)" strokeWidth="16" strokeLinecap="round" />
              <circle cx="208" cy="300" r="12" fill="var(--accent)" />
              <circle cx="208" cy="300" r="5" fill="var(--bg)" />
              {/* gripper at the end of the forearm */}
              <g transform="translate(291 344)">
                <circle r="8" fill="var(--accent)" />
                <rect x="6" y="-10" width="16" height="5" rx="2" fill="var(--fg)" />
                <rect x="6" y="5" width="16" height="5" rx="2" fill="var(--fg)" />
              </g>
            </g>
          </g>
          <text x="118" y="560" textAnchor="middle" className="lbl-dim">
            Robot
          </text>
          <g className="codes">
            <Code href="/parts/tm-act-80-100" x={60} y={404} anchor="end">
              TM-ACT
            </Code>
          </g>
        </g>

        {/* ── The drone (top view), built step by step ── */}
        <g className="anim lift">
          {/* props spin under everything else, then motors on top */}
          <g className="anim props">
            {TIPS.map((t, i) => (
              <Prop key={i} x={t.x} y={t.y} />
            ))}
          </g>
          <g className="anim frame">
            {TIPS.map((t, i) => (
              <line key={i} x1={C.x} y1={C.y} x2={t.x} y2={t.y} stroke="var(--fg)" strokeWidth="11" strokeLinecap="round" />
            ))}
            <rect x={C.x - 34} y={C.y - 28} width="68" height="56" rx="10" fill="var(--fg)" />
          </g>
          <g className="anim esc">
            {TIPS.map((t, i) => (
              <rect key={i} x={(C.x + t.x) / 2 - 9} y={(C.y + t.y) / 2 - 7} width="18" height="14" rx="2" fill="#3B82F6" stroke="var(--bg)" strokeWidth="1.5" />
            ))}
          </g>
          {TIPS.map((t, i) => (
            <g key={i} className={`anim mot${i}`}>
              <Motor x={t.x} y={t.y} />
            </g>
          ))}
          <g className="anim fc">
            <rect x={C.x - 18} y={C.y - 18} width="36" height="36" rx="4" fill="#22C55E" stroke="var(--bg)" strokeWidth="2" />
            <rect x={C.x - 7} y={C.y - 7} width="14" height="14" rx="1" fill="var(--fg)" />
          </g>
          <g className="anim gnss">
            <circle cx={C.x} cy={C.y + 44} r="11" fill="var(--bg-elev)" stroke="var(--accent)" strokeWidth="3" />
            <path d={`M${C.x - 5} ${C.y + 44} h10 M${C.x} ${C.y + 39} v10`} stroke="var(--accent)" strokeWidth="2" />
          </g>

          {/* part codes beside the drone */}
          <g className="codes">
            <g className="anim l-frame">
              <Code href="/parts/tm-frm-650-x4" x={C.x} y={C.y - 112} anchor="middle">
                TM-FRM-650-X4
              </Code>
            </g>
            <g className="anim l-mot">
              <Code href="/parts/tm-mot-4114-400" x={TIPS[1]!.x + 56} y={TIPS[1]!.y + 5}>
                TM-MOT-4114-400
              </Code>
            </g>
            <g className="anim l-esc">
              <Code href="/parts/tm-esc-45-6s" x={TIPS[2]!.x + 56} y={TIPS[2]!.y - 30}>
                TM-ESC-45-6S
              </Code>
            </g>
            <g className="anim l-fc">
              <Code href="/parts/tm-fct-h7-30" x={TIPS[2]!.x + 56} y={TIPS[2]!.y + 5}>
                TM-FCT-H7-30
              </Code>
            </g>
            <g className="anim l-gnss">
              <Code href="/parts/tm-gns-l1l5-m" x={C.x} y={C.y + 82} anchor="middle">
                TM-GNS-L1L5-M
              </Code>
            </g>
            <g className="anim l-prop">
              <Code href="/parts/tm-prp-1550-f2" x={TIPS[1]!.x + 56} y={TIPS[1]!.y - 22}>
                TM-PRP-1550-F2
              </Code>
            </g>
          </g>
        </g>

        {/* Batch test: a scan line sweeps the drone, then a pass stamp */}
        <rect className="anim scan" x={C.x - 3} y={C.y - 120} width="6" height="240" rx="3" fill="#22C55E" opacity="0" />
        <g className="anim pass">
          <rect x={C.x - 92} y={C.y - 168} width="184" height="32" rx="16" fill="#16A34A" />
          <text x={C.x} y={C.y - 147} textAnchor="middle" style={{ font: "600 15px ui-sans-serif, system-ui, sans-serif", fill: "#F0FDF4" }}>
            ✓ Batch tested · passed
          </text>
        </g>

        {/* Step captions */}
        <g className="caps">
          {CAPTIONS.map((c, i) => (
            <text key={c.text} x="30" y="60" className={`cap anim c${i}`}>
              {c.text}
            </text>
          ))}
        </g>
        <text x="30" y="60" className="cap cap-static">
          Built from Timule parts
        </text>
      </svg>
      <figcaption className="mt-3 text-center text-sm text-fg-subtle">
        Illustration: a drone built from Timule parts by a robot on Timule actuators, beside a server rack running on Timule fans, power and cooling.{" "}
        <Link href="/parts" className="text-fg-muted underline-offset-4 hover:text-fg hover:underline">
          See every part
        </Link>
      </figcaption>
    </figure>
  );
}
