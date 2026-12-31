import { type Subject, subjectKey } from "./metric.ts";

type Total<S extends Subject> = { readonly subject: S; readonly value: number };

export function sumBySubject<Item, S extends Subject>(
  items: readonly Item[],
  subjectOf: (item: Item) => S,
  amountOf: (item: Item) => number,
): Total<S>[] {
  const totals = new Map<string, Total<S>>();
  for (const item of items) {
    const subject = subjectOf(item);
    const key = subjectKey(subject);
    const previous = totals.get(key)?.value ?? 0;
    totals.set(key, { subject, value: previous + amountOf(item) });
  }
  return [...totals.values()];
}
