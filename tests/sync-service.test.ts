import { expect, test } from "vitest";
import type { Connection } from "../src/connections/connection.ts";
import type { ConnectorDefinition } from "../src/connections/connector.ts";
import { SyncService } from "../src/data/sync-service.ts";
import {
  InMemoryConnectionStore,
  InMemoryRecordStore,
} from "../src/infrastructure/in-memory-stores.ts";
import { Registry } from "../src/shared/registry.ts";
import { daysAgo, fakeConnector, fixedClock, NOW, sale } from "./support/fixtures.ts";

const connectionTo = (connectorId: string): Connection => ({
  id: `baglanti-${connectorId}`,
  workspaceId: "isletme-1",
  connectorId,
  connectedAt: daysAgo(30),
});

async function createSync(...connectors: ConnectorDefinition[]) {
  const connections = new InMemoryConnectionStore();
  for (const connector of connectors) await connections.save(connectionTo(connector.id));
  const records = new InMemoryRecordStore();
  const service = new SyncService({
    connectors: new Registry("bağlantı türü", connectors),
    connections,
    vault: {
      save: async () => {},
      read: async () => ({ apiKey: "gecerli" }),
      remove: async () => {},
    },
    records,
    clock: fixedClock,
  });
  return { service, records, connections };
}

test("kaynaktan gelen kayıtları ortak depoya yazar", async () => {
  const record = sale();
  const { service, records } = await createSync(
    fakeConnector([{ kind: "sales", records: [record] }]),
  );
  const [result] = await service.syncAll("isletme-1");
  expect(result).toMatchObject({ status: "synced", savedCount: 1 });
  expect((await records.snapshot("isletme-1")).sales).toEqual([record]);
});

test("tekrar çekilen kayıt çoğalmaz", async () => {
  const { service, records } = await createSync(
    fakeConnector([{ kind: "sales", records: [sale()] }]),
  );
  await service.syncAll("isletme-1");
  await service.syncAll("isletme-1");
  expect((await records.snapshot("isletme-1")).sales).toHaveLength(1);
});

test("ortak formata uymayan kayıtlar depoya girmez, sayısı bildirilir", async () => {
  const { service, records } = await createSync(
    fakeConnector([{ kind: "sales", records: [sale(), { sku: "eksik" }] }]),
  );
  const [result] = await service.syncAll("isletme-1");
  expect(result).toMatchObject({ status: "synced", savedCount: 1, rejectedCount: 1 });
  expect((await records.snapshot("isletme-1")).sales).toHaveLength(1);
});

test("bir kaynağın hatası diğerlerini durdurmaz", async () => {
  const broken = fakeConnector([], {
    id: "bozuk",
    // biome-ignore lint/correctness/useYield: hata, ilk kayıttan önce oluşuyor
    async *pull() {
      throw new Error("servis kapalı");
    },
  });
  const { service } = await createSync(
    broken,
    fakeConnector([{ kind: "sales", records: [sale()] }]),
  );
  const results = await service.syncAll("isletme-1");
  expect(results).toMatchObject([
    { status: "failed", reason: "servis kapalı" },
    { status: "synced" },
  ]);
});

test("sonraki çekim son başarılı çekimden devam eder", async () => {
  const seen: (Date | undefined)[] = [];
  const connector = fakeConnector([], {
    async *pull({ since }) {
      seen.push(since);
      yield { kind: "sales", records: [] };
    },
  });
  const { service } = await createSync(connector);
  await service.syncAll("isletme-1");
  await service.syncAll("isletme-1");
  expect(seen).toEqual([undefined, NOW]);
});
