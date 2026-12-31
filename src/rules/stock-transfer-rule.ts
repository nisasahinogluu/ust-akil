import { daysOfCover } from "../metrics/days-of-cover.ts";
import type { MetricSet } from "../metrics/metric.ts";
import { dailySales } from "../metrics/sales-metrics.ts";
import { stockOnHand } from "../metrics/stock-metrics.ts";
import type { LocationSubject } from "../metrics/subjects.ts";
import type { Area, Finding, Rule } from "./rule.ts";

const RULE_ID = "stock-transfer";

export type StockTransferSettings = {
  /** Stoğu bundan az gün yeten yer, alıcıdır. */
  readonly lowCoverDays: number;
  /** Stoğu bundan çok gün yeten yer, vericidir. */
  readonly highCoverDays: number;
  /** Aktarımdan sonra iki tarafta da hedeflenen yeterlilik. */
  readonly targetCoverDays: number;
};

type LocationStock = {
  readonly subject: LocationSubject;
  readonly coverDays: number;
  /** Hedefin üstündeki adet; eksiyse o kadar ihtiyaç vardır. */
  readonly surplus: number;
};

type Transfer = {
  readonly from: LocationStock;
  readonly to: LocationStock;
  readonly quantity: number;
};

/** Aynı ürünün stoğu bir yerde biterken başka yerde yatıyorsa aktarım önerir. */
export function createStockTransferRule(settings: StockTransferSettings): Rule {
  return {
    id: RULE_ID,
    evaluate: ({ metrics, titleOf }) => {
      const stocks = readLocationStocks(metrics, settings.targetCoverDays);
      return [...Map.groupBy(stocks, (stock) => stock.subject.sku)].flatMap(([sku, locations]) =>
        planTransfers(locations, settings).map((transfer) => toFinding(transfer, titleOf(sku))),
      );
    },
  };
}

function readLocationStocks(metrics: MetricSet, targetCoverDays: number): LocationStock[] {
  return metrics.of(daysOfCover).map(({ subject, value: coverDays }) => {
    const quantity = metrics.valueOf(stockOnHand, subject) ?? 0;
    const soldPerDay = metrics.valueOf(dailySales, subject) ?? 0;
    return { subject, coverDays, surplus: quantity - Math.ceil(soldPerDay * targetCoverDays) };
  });
}

/** En acil alıcıdan başlar; dağıtılan stoğu vericinin fazlasından düşer. */
function planTransfers(
  locations: readonly LocationStock[],
  settings: StockTransferSettings,
): Transfer[] {
  const receivers = locations
    .filter((location) => location.coverDays < settings.lowCoverDays)
    .sort((a, b) => a.coverDays - b.coverDays);
  const donors = locations
    .filter((location) => location.coverDays > settings.highCoverDays)
    .map((location) => ({ location, available: location.surplus }));

  return receivers.flatMap((to) => {
    const donor = donors.toSorted((a, b) => b.available - a.available)[0];
    const quantity = Math.min(donor?.available ?? 0, -to.surplus);
    if (!donor || quantity <= 0) return [];
    donor.available -= quantity;
    return [{ from: donor.location, to, quantity }];
  });
}

function toFinding({ from, to, quantity }: Transfer, title: string): Finding {
  const source = from.subject.locationId;
  const target = to.subject.locationId;
  const areas: Area[] = [...new Set([from.subject.channel, to.subject.channel])];
  return {
    id: [RULE_ID, to.subject.sku, to.subject.channel, target].join(":"),
    ruleId: RULE_ID,
    areas,
    severity: to.coverDays < 1 ? "critical" : "warning",
    subject: to.subject,
    summary: `${title}: ${target} stoğu ${Math.floor(to.coverDays)} gün yeter, ${source} tarafında fazla var`,
    proposal: `${title}: ${source} konumundan ${target} konumuna ${quantity} adet kaydır`,
    facts: {
      from: source,
      to: target,
      quantity,
      fromCoverDays: Math.floor(from.coverDays),
      toCoverDays: Math.floor(to.coverDays),
    },
  };
}
