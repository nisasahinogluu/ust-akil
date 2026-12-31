import { daysOfCover } from "./days-of-cover.ts";
import type { MetricDefinition } from "./metric.ts";
import { dailySales, salesGrowth, unitsSold } from "./sales-metrics.ts";
import { stockOnHand } from "./stock-metrics.ts";
import { clickThroughRate, searchImpressions } from "./traffic-metrics.ts";

export const defaultMetrics: readonly MetricDefinition[] = [
  unitsSold,
  dailySales,
  salesGrowth,
  stockOnHand,
  daysOfCover,
  searchImpressions,
  clickThroughRate,
];
