import type { Channel } from "../domain/channel.ts";
import type { Snapshot } from "../domain/records.ts";

/** Ölçümün neyle ilgili olduğu. Verilmeyen alan "hepsi" demektir. */
export type Subject = {
  readonly sku: string;
  readonly channel?: Channel;
  readonly locationId?: string;
};

export type Metric<S extends Subject = Subject> = {
  readonly metricId: string;
  readonly subject: S;
  readonly value: number;
};

/** `end` anında biten, `days` gün uzunluğundaki dönem. */
export type Period = { readonly end: Date; readonly days: number };

/** Saf hesap: aynı veri her zaman aynı sonucu verir, dış dünyaya dokunmaz. */
export type MetricDefinition<S extends Subject = Subject> = {
  readonly id: string;
  compute(snapshot: Snapshot, period: Period): Metric<S>[];
};

/** Hesaplanmış ölçümler. Kurallar ham veriyi değil yalnızca bunu görür. */
export class MetricSet {
  readonly #byDefinition: ReadonlyMap<string, readonly Metric[]>;

  constructor(entries: Iterable<readonly [string, readonly Metric[]]>) {
    this.#byDefinition = new Map(entries);
  }

  of<S extends Subject>(definition: MetricDefinition<S>): readonly Metric<S>[] {
    return (this.#byDefinition.get(definition.id) ?? []) as readonly Metric<S>[];
  }

  valueOf<S extends Subject>(definition: MetricDefinition<S>, subject: S): number | undefined {
    const key = subjectKey(subject);
    return this.of(definition).find((metric) => subjectKey(metric.subject) === key)?.value;
  }
}

export function computeMetrics(
  definitions: readonly MetricDefinition[],
  snapshot: Snapshot,
  period: Period,
): MetricSet {
  return new MetricSet(
    definitions.map((definition) => [definition.id, definition.compute(snapshot, period)]),
  );
}

export function subjectKey({ sku, channel, locationId }: Subject): string {
  return JSON.stringify([sku, channel, locationId]);
}
