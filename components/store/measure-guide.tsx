import { MEASUREMENT_HELP, MEASUREMENT_LABEL, type Measurement } from "@/lib/domain";

const TOP: Measurement[] = ["chest_width", "total_length", "sleeve_length", "shoulder_width"];
const BOTTOM: Measurement[] = ["waist", "hip", "leg_length"];
const LETTERS = "ABCDEFG";

const Mark = ({ x, y, children }: { x: number; y: number; children: string }) => (
  <g><circle cx={x} cy={y} r="11" fill="var(--ink)" /><text x={x} y={y + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--on-ink)">{children}</text></g>
);
const Line = ({ d, m }: { d: string; m: string }) => <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2" markerStart={`url(#${m})`} markerEnd={`url(#${m})`} />;
const Defs = ({ id }: { id: string }) => <defs><marker id={id} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 8 4 0 8z" fill="var(--accent)" /></marker></defs>;
const shape = { fill: "var(--color-mist)", stroke: "var(--ink)", strokeWidth: 2, strokeLinejoin: "round" as const };

const Tee = () => (
  <svg viewBox="0 0 320 300" className="w-full max-w-sm" role="img" aria-label="Remera con las medidas marcadas: A ancho de pecho, B largo total, C largo de mangas, D ancho de hombros">
    <Defs id="punta-a" />
    <path d="M118 40 Q160 66 202 40 L236 54 L292 116 L256 146 L234 124 L234 276 L86 276 L86 124 L64 146 L28 116 L84 54 Z" {...shape} />
    <Line m="punta-a" d="M90 134 H230" /><Mark x={160} y={134}>A</Mark>
    <Line m="punta-a" d="M206 44 V272" /><Mark x={206} y={210}>B</Mark>
    <Line m="punta-a" d="M80 50 L24 111" /><Mark x={46} y={74}>C</Mark>
    <Line m="punta-a" d="M86 24 H234" /><Mark x={160} y={24}>D</Mark>
  </svg>
);
const Pants = () => (
  <svg viewBox="0 0 320 300" className="w-full max-w-sm" role="img" aria-label="Pantalón con las medidas marcadas: E cintura, F cadera, G largo de pierna">
    <Defs id="punta-b" />
    <path d="M110 34 H210 L222 90 L228 282 H176 L160 118 L144 282 H92 L98 90 Z" {...shape} />
    <Line m="punta-b" d="M112 46 H208" /><Mark x={160} y={46}>E</Mark>
    <Line m="punta-b" d="M101 90 H219" /><Mark x={160} y={90}>F</Mark>
    <Line m="punta-b" d="M246 34 V282" /><Mark x={246} y={160}>G</Mark>
  </svg>
);

export function MeasureGuide() {
  return (
    <div className="grid gap-x-16 gap-y-12 md:grid-cols-2">
      {([[TOP, Tee, "Remeras, buzos y camperas"], [BOTTOM, Pants, "Pantalones"]] as const).map(([list, Drawing, title], g) => (
        <section key={title}>
          <h3 className="text-lg font-bold">{title}</h3>
          <div className="mt-4"><Drawing /></div>
          <dl className="mt-4">
            {list.map((m, i) => (
              <div key={m} className="border-t border-line py-3">
                <dt className="font-semibold">{LETTERS[(g ? TOP.length : 0) + i]}. {MEASUREMENT_LABEL[m]}</dt>
                <dd className="text-graphite">{MEASUREMENT_HELP[m]}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
