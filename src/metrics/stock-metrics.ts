import type { MetricDefinition } from "./metric.ts";
import { type LocationSubject, locationSubject } from "./subjects.ts";
import { sumBySubject } from "./sum-by-subject.ts";

/** Ürünün bir lokasyondaki güncel stok adedi. */
export const stockOnHand: MetricDefinition<LocationSubject> = {
  id: "stock-on-hand",
  compute: (snapshot) =>
    sumBySubject(snapshot.stock, locationSubject, (stock) => stock.quantity).map((total) => ({
      metricId: "stock-on-hand",
      ...total,
    })),
};
