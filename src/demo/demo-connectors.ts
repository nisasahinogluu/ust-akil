import type {
  ConnectorCategory,
  ConnectorDefinition,
  SyncBatch,
} from "../connections/connector.ts";
import type { Channel } from "../domain/channel.ts";
import type { RecordKind, Sale } from "../domain/records.ts";
import { DAY_MS } from "../shared/clock.ts";

type DemoSource = {
  readonly id: string;
  readonly name: string;
  readonly category: ConnectorCategory;
  readonly batches: readonly SyncBatch[];
};

type DailySalesPattern = {
  readonly sku: string;
  readonly channel: Channel;
  readonly locationId: string;
  readonly unitsPerDay: number;
  readonly fromDaysAgo: number;
};

const COAT = { sku: "KABAN-01", title: "Yün Kaban" };
const DRESS = { sku: "ELBISE-07", title: "Keten Elbise" };

// Bütün veriler uydurmadır; hiçbir gerçek servise bağlanılmaz.
export const demoConnectors: readonly ConnectorDefinition[] = [
  createDemoConnector({
    id: "demo-stores",
    name: "Demo Mağazalar",
    category: "erp",
    batches: [
      { kind: "products", records: [COAT, DRESS] },
      {
        kind: "sales",
        records: steadySales({
          sku: COAT.sku,
          channel: "retail",
          locationId: "Kadıköy",
          unitsPerDay: 2,
          fromDaysAgo: 60,
        }),
      },
      {
        kind: "stock",
        records: [
          { sku: COAT.sku, channel: "retail", locationId: "Kadıköy", quantity: 6 },
          { sku: COAT.sku, channel: "wholesale", locationId: "Merkez Depo", quantity: 140 },
        ],
      },
    ],
  }),
  createDemoConnector({
    id: "demo-marketplace",
    name: "Demo Pazar Yeri",
    category: "marketplace",
    batches: [
      {
        kind: "sales",
        records: steadySales({
          sku: DRESS.sku,
          channel: "marketplace",
          locationId: "Pazar Yeri",
          unitsPerDay: 3,
          fromDaysAgo: 40,
        }),
      },
    ],
  }),
  createDemoConnector({
    id: "demo-analytics",
    name: "Demo Arama Verisi",
    category: "analytics",
    batches: [
      {
        kind: "traffic",
        records: [
          {
            sku: DRESS.sku,
            channel: "website",
            source: "search",
            date: daysBeforeNow(3),
            impressions: 8400,
            clicks: 42,
          },
        ],
      },
    ],
  }),
];

function createDemoConnector({ batches, ...identity }: DemoSource): ConnectorDefinition {
  return {
    ...identity,
    provides: [...new Set<RecordKind>(batches.map((batch) => batch.kind))],
    auth: {
      type: "keys",
      fields: [{ name: "apiKey", label: "API anahtarı", secret: true }],
    },
    verify: async ({ apiKey }) => apiKey === "demo",
    async *pull() {
      yield* batches;
    },
  };
}

function steadySales({ unitsPerDay, fromDaysAgo, ...place }: DailySalesPattern): Sale[] {
  return Array.from({ length: fromDaysAgo }, (_, day) => ({
    ...place,
    externalId: `${place.sku}-${place.locationId}-${day}`,
    quantity: unitsPerDay,
    revenueMinor: unitsPerDay * 150_000,
    currency: "TRY",
    soldAt: daysBeforeNow(day),
  }));
}

function daysBeforeNow(days: number): Date {
  return new Date(Date.now() - days * DAY_MS);
}
