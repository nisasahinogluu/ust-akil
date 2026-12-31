import { type MetricDefinition, subjectKey } from "./metric.ts";
import { dailySales } from "./sales-metrics.ts";
import { stockOnHand } from "./stock-metrics.ts";
import type { LocationSubject } from "./subjects.ts";

/** Üst sınır: hiç satmayan ürünün stoğu sonsuza kadar yeter; sayı sonlu kalsın. */
export const MAX_COVER_DAYS = 365;

/** Eldeki stoğun, şu anki satış hızıyla kaç gün yeteceği. */
export const daysOfCover: MetricDefinition<LocationSubject> = {
  id: "days-of-cover",
  compute: (snapshot, period) => {
    const rates = new Map(
      dailySales
        .compute(snapshot, period)
        .map((metric) => [subjectKey(metric.subject), metric.value]),
    );
    return stockOnHand.compute(snapshot, period).map(({ subject, value: quantity }) => ({
      metricId: "days-of-cover",
      subject,
      value: coverDays(quantity, rates.get(subjectKey(subject)) ?? 0),
    }));
  },
};

function coverDays(quantity: number, soldPerDay: number): number {
  if (soldPerDay === 0) return MAX_COVER_DAYS;
  return Math.min(quantity / soldPerDay, MAX_COVER_DAYS);
}
