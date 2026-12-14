import Link from "next/link";
import type { CarriedGroup } from "@/lib/v2/rules";

/** Submitted values from an earlier module, shown again where the next module needs them. */
export function CarriedForward({ group }: { group: CarriedGroup }) {
  const id = `carried-${group.fromModule}`;
  return (
    <section className="ob-callout ob-callout--checked gl-v2carried" aria-labelledby={id}>
      <h2 id={id} className="ob-callout__label ob-p">
        Carried forward from Module {group.fromModule}: {group.recordTitle}
      </h2>
      <p className="ob-p">{group.note}</p>
      {group.values.length ? (
        <dl className="gl-v2carried__values">
          {group.values.map((v) => (
            <div key={v.fieldId}>
              <dt>{v.question}</dt>
              <dd>{v.answer}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="ob-p ob-secondary">Nothing was submitted for this in Module {group.fromModule}.</p>
      )}
      <p className="ob-p">
        <Link className="gl-link" href={`/modules/${group.fromModule}/record`}>
          Open your Module {group.fromModule} record
        </Link>
      </p>
    </section>
  );
}
