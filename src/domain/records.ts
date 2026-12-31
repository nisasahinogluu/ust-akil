import { z } from "zod";
import { channelSchema } from "./channel.ts";

const sku = z.string().min(1);
const count = z.number().int().nonnegative();

const productSchema = z.object({
  sku,
  title: z.string().min(1),
  category: z.string().optional(),
});

const saleSchema = z.object({
  externalId: z.string().min(1),
  sku,
  channel: channelSchema,
  locationId: z.string().min(1),
  /** İadeler negatif adetle gelir. */
  quantity: z.number().int(),
  /** Kuruş gibi en küçük para birimi; ondalık yuvarlama hatasını önler. */
  revenueMinor: z.number().int(),
  currency: z.string().length(3),
  soldAt: z.date(),
});

const stockLevelSchema = z.object({
  sku,
  channel: channelSchema,
  locationId: z.string().min(1),
  quantity: count,
});

const trafficSchema = z.object({
  sku,
  channel: channelSchema,
  /** Trafiğin geldiği yer: "search", "shopping" gibi. */
  source: z.string().min(1),
  date: z.date(),
  impressions: count,
  clicks: count,
});

export type Product = z.infer<typeof productSchema>;
export type Sale = z.infer<typeof saleSchema>;
export type StockLevel = z.infer<typeof stockLevelSchema>;
export type Traffic = z.infer<typeof trafficSchema>;

export type RecordTypes = {
  products: Product;
  sales: Sale;
  stock: StockLevel;
  traffic: Traffic;
};
export type RecordKind = keyof RecordTypes;

/** Bir işletmenin bütün kaynaklarından gelen kayıtlar, ortak formatta. */
export type Snapshot = { readonly [Kind in RecordKind]: readonly RecordTypes[Kind][] };

type RecordDefinition<Item> = {
  readonly schema: z.ZodType<Item>;
  /** Aynı kaynaktan tekrar gelen kaydı tanıyan doğal anahtar. */
  readonly keyOf: (record: Item) => string;
};

export const recordDefinitions: {
  readonly [Kind in RecordKind]: RecordDefinition<RecordTypes[Kind]>;
} = {
  products: { schema: productSchema, keyOf: (product) => product.sku },
  sales: { schema: saleSchema, keyOf: (sale) => sale.externalId },
  stock: {
    schema: stockLevelSchema,
    keyOf: (stock) => joinKey(stock.sku, stock.channel, stock.locationId),
  },
  traffic: {
    schema: trafficSchema,
    keyOf: (traffic) =>
      joinKey(traffic.sku, traffic.channel, traffic.source, traffic.date.toISOString()),
  },
};

function joinKey(...parts: string[]): string {
  return JSON.stringify(parts);
}
