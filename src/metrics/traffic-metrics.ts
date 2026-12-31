import type { Snapshot, Traffic } from "../domain/records.ts";
import type { MetricDefinition, Period } from "./metric.ts";
import { isWithin } from "./period.ts";
import { type ChannelSubject, channelSubject } from "./subjects.ts";
import { sumBySubject } from "./sum-by-subject.ts";

const SEARCH_SOURCE = "search";

/** Ürünün arama sonuçlarında kaç kez göründüğü. */
export const searchImpressions: MetricDefinition<ChannelSubject> = {
  id: "search-impressions",
  compute: (snapshot, period) =>
    searchTotals(snapshot, period, (traffic) => traffic.impressions).map((total) => ({
      metricId: "search-impressions",
      ...total,
    })),
};

/** Aramada görünen ürünün tıklanma oranı (0 ile 1 arası). */
export const clickThroughRate: MetricDefinition<ChannelSubject> = {
  id: "click-through-rate",
  compute: (snapshot, period) => {
    const clicks = searchTotals(snapshot, period, (traffic) => traffic.clicks);
    // Aynı kayıtlardan toplandıkları için iki listenin sırası aynıdır.
    return searchTotals(snapshot, period, (traffic) => traffic.impressions).map(
      ({ subject, value: impressions }, index) => ({
        metricId: "click-through-rate",
        subject,
        value: impressions === 0 ? 0 : (clicks[index]?.value ?? 0) / impressions,
      }),
    );
  },
};

function searchTotals(snapshot: Snapshot, period: Period, amountOf: (traffic: Traffic) => number) {
  const searchTraffic = snapshot.traffic.filter(
    (traffic) => traffic.source === SEARCH_SOURCE && isWithin(traffic.date, period),
  );
  return sumBySubject(searchTraffic, channelSubject, amountOf);
}
