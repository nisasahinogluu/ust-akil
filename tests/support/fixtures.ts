import type { ConnectorDefinition, SyncBatch } from "../../src/connections/connector.ts";
import type { Sale, Snapshot, StockLevel, Traffic } from "../../src/domain/records.ts";
import type { Finding } from "../../src/rules/rule.ts";
import type { Clock } from "../../src/shared/clock.ts";

export const NOW = new Date("2026-06-30T12:00:00Z");
export const fixedClock: Clock = { now: () => NOW };

export function daysAgo(days: number): Date {
  return new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);
}

let saleSequence = 0;

export function sale(overrides: Partial<Sale> = {}): Sale {
  saleSequence += 1;
  return {
    externalId: `sale-${saleSequence}`,
    sku: "CEKET-01",
    channel: "retail",
    locationId: "kadikoy",
    quantity: 1,
    revenueMinor: 100_000,
    currency: "TRY",
    soldAt: daysAgo(1),
    ...overrides,
  };
}

export function stock(overrides: Partial<StockLevel> = {}): StockLevel {
  return {
    sku: "CEKET-01",
    channel: "retail",
    locationId: "kadikoy",
    quantity: 10,
    ...overrides,
  };
}

export function traffic(overrides: Partial<Traffic> = {}): Traffic {
  return {
    sku: "CEKET-01",
    channel: "website",
    source: "search",
    date: daysAgo(1),
    impressions: 1000,
    clicks: 50,
    ...overrides,
  };
}

/** Verilen kayıtları döndüren, "gecerli" anahtarını kabul eden sahte bağlantı. */
export function fakeConnector(
  batches: SyncBatch[] = [],
  overrides: Partial<ConnectorDefinition> = {},
): ConnectorDefinition {
  return {
    id: "fake",
    name: "Sahte Kaynak",
    category: "website",
    provides: ["sales"],
    auth: { type: "keys", fields: [{ name: "apiKey", label: "API anahtarı", secret: true }] },
    verify: async (credentials) => credentials.apiKey === "gecerli",
    async *pull() {
      yield* batches;
    },
    ...overrides,
  };
}

export function snapshot(overrides: Partial<Snapshot> = {}): Snapshot {
  return { products: [], sales: [], stock: [], traffic: [], ...overrides };
}

export function finding(overrides: Partial<Finding> = {}): Finding {
  return {
    id: "bulgu-1",
    ruleId: "stock-transfer",
    areas: ["retail"],
    severity: "warning",
    subject: { sku: "CEKET-01" },
    summary: "Kadıköy'de stok bitiyor",
    proposal: "Moda'dan Kadıköy'e 5 adet kaydır",
    facts: { quantity: 5 },
    ...overrides,
  };
}
