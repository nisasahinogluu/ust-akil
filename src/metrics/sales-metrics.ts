import type { Sale, Snapshot } from "../domain/records.ts";
import type { MetricDefinition, Period, Subject } from "./metric.ts";
import { isWithin, precedingPeriod } from "./period.ts";
import {
  type ChannelSubject,
  channelSubject,
  type LocationSubject,
  locationSubject,
} from "./subjects.ts";
import { sumBySubject } from "./sum-by-subject.ts";

/** Ürünün bir kanalda dönem içinde satılan net adedi (iadeler düşülmüş). */
export const unitsSold: MetricDefinition<ChannelSubject> = {
  id: "units-sold",
  compute: (snapshot, period) =>
    netUnits(snapshot, period, channelSubject).map((total) => ({
      metricId: "units-sold",
      ...total,
    })),
};

/** Ürünün bir lokasyonda günde ortalama kaç adet sattığı. */
export const dailySales: MetricDefinition<LocationSubject> = {
  id: "daily-sales",
  compute: (snapshot, period) =>
    netUnits(snapshot, period, locationSubject).map(({ subject, value }) => ({
      metricId: "daily-sales",
      subject,
      value: value / period.days,
    })),
};

/**
 * Bu dönemin satışının, önceki eşit dönemin satışına oranı (1 = değişmedi).
 * Önceki dönem en az 1 adet sayılır; yeni ürünlerde sıfıra bölme olmaz.
 */
export const salesGrowth: MetricDefinition<ChannelSubject> = {
  id: "sales-growth",
  compute: (snapshot, period) => {
    const previousTotals = netUnits(snapshot, precedingPeriod(period), channelSubject);
    return netUnits(snapshot, period, channelSubject).map(({ subject, value }) => {
      const previous = previousTotals.find(
        (total) => total.subject.sku === subject.sku && total.subject.channel === subject.channel,
      );
      const baseline = Math.max(previous?.value ?? 0, 1);
      return { metricId: "sales-growth", subject, value: value / baseline };
    });
  },
};

function netUnits<S extends Subject>(
  snapshot: Snapshot,
  period: Period,
  subjectOf: (sale: Sale) => S,
) {
  const salesInPeriod = snapshot.sales.filter((sale) => isWithin(sale.soldAt, period));
  return sumBySubject(salesInPeriod, subjectOf, (sale) => sale.quantity).map((total) => ({
    ...total,
    value: Math.max(total.value, 0),
  }));
}
