# Genişletme

Yeni bir parça eklemek için mevcut kodu değiştirmek gerekmez: tanımı yazın ve `createUstAkil` çağrısına verin.

```ts
const ustAkil = createUstAkil({
  connectors: [myShopConnector],
  metrics: defaultMetrics,
  rules: [...defaultRules, overstockRule],
  agents: [...defaultAgents, warehouseAgent],
  reasoner,
  encryptionKey,
});
```

`metrics`, `rules` ve `agents` verilmezse varsayılanlar kullanılır. Aynı kimlikli iki parça hata verir.

## Yeni bağlantı

Kaynağın verisini ortak formata çeviren bir `ConnectorDefinition` yazın.

```ts
import type { ConnectorDefinition } from "../src/index.ts";

export const myShopConnector: ConnectorDefinition = {
  id: "my-shop",
  name: "Mağazam",
  category: "website",
  provides: ["stock"],
  auth: { type: "keys", fields: [{ name: "apiKey", label: "API anahtarı", secret: true }] },
  verify: async ({ apiKey = "" }) => (await fetchStock(apiKey)).ok,
  async *pull({ credentials: { apiKey = "" } }) {
    const items = (await (await fetchStock(apiKey)).json()) as { code: string; count: number }[];
    yield {
      kind: "stock",
      records: items.map((item) => ({
        sku: item.code,
        channel: "website",
        locationId: "web-depo",
        quantity: item.count,
      })),
    };
  },
};

function fetchStock(apiKey: string): Promise<Response> {
  return fetch("https://api.example.com/stock", { headers: { authorization: `Bearer ${apiKey}` } });
}
```

- Kullanıcı anahtar girmek yerine kaynağın sayfasında giriş yapacaksa `auth` için `type: "login"` kullanın; `loginUrl` ve `exchangeCode` yazmanız yeterlidir.
- `since` doluysa yalnızca o andan sonra değişen kayıtları istemek yeter. Çok sayfalı kaynaklarda her sayfayı ayrı `yield` edin.
- Kayıt alanları [src/domain/records.ts](../src/domain/records.ts) içindedir.

## Yeni ölçüm

```ts
import type { MetricDefinition } from "../src/index.ts";

export const catalogSize: MetricDefinition = {
  id: "catalog-size",
  compute: ({ products }) =>
    products.map(({ sku }) => ({ metricId: "catalog-size", subject: { sku }, value: 1 })),
};
```

## Yeni kural

Eşikleri parametre yapın; her işletmenin eşiği farklı olabilir.

```ts
import type { Rule } from "../src/index.ts";
import { daysOfCover } from "../src/metrics/days-of-cover.ts";

export function createOverstockRule({ maximumCoverDays }: { maximumCoverDays: number }): Rule {
  return {
    id: "overstock",
    evaluate: ({ metrics, titleOf }) =>
      metrics
        .of(daysOfCover)
        .filter((metric) => metric.value > maximumCoverDays)
        .map(({ subject, value }) => ({
          id: `overstock:${subject.sku}:${subject.channel}:${subject.locationId}`,
          ruleId: "overstock",
          areas: [subject.channel],
          severity: "info",
          subject,
          summary: `${titleOf(subject.sku)}: stok ${Math.floor(value)} gün yeter`,
          proposal: `${titleOf(subject.sku)}: indirim veya kampanya planla`,
          facts: { coverDays: Math.floor(value) },
        })),
  };
}
```

## Yeni ajan

Ajan için kod yazılmaz, tanım yazılır.

```ts
import type { Agent } from "../src/index.ts";

export const warehouseAgent: Agent = {
  id: "warehouse",
  name: "Depo",
  areas: ["wholesale", "retail"],
  instructions: "Depoyu yönetiyorsun. Sevkiyatları birleştirmeye odaklan.",
};
```

## Çekirdeği değiştirmeyi gerektirenler

| Ne | Nerede |
|---|---|
| Yeni kayıt türü (örneğin reklam harcaması) | `src/domain/records.ts` ve depo uygulamaları |
| Yeni satış kanalı | `src/domain/channel.ts` |
| Yeni ajan alanı | `Area`, `src/rules/rule.ts` |
| Kalıcı veritabanı | `Stores` arayüzlerini uygulayıp `stores` seçeneğiyle verin |
| Başka bir yapay zekâ | `Reasoner` arayüzünü uygulayıp `reasoner` olarak verin |
