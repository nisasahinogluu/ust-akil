import { randomBytes } from "node:crypto";
import { expect, test } from "vitest";
import { ConnectionService } from "../src/connections/connection-service.ts";
import type { ConnectorDefinition } from "../src/connections/connector.ts";
import { EncryptedCredentialVault } from "../src/infrastructure/encrypted-credential-vault.ts";
import {
  InMemoryConnectionStore,
  InMemoryPendingLoginStore,
  InMemoryRecordStore,
  InMemorySecretStore,
} from "../src/infrastructure/in-memory-stores.ts";
import { InvalidCredentialsError, NotFoundError } from "../src/shared/errors.ts";
import { Registry } from "../src/shared/registry.ts";
import { fakeConnector, NOW, sale } from "./support/fixtures.ts";

const loginConnector = fakeConnector([], {
  id: "girisli",
  auth: {
    type: "login",
    loginUrl: ({ state, redirectUri }) =>
      `https://ornek.test/giris?state=${state}&r=${redirectUri}`,
    exchangeCode: async ({ code }) => ({ apiKey: code }),
  },
});

function createService(connectors: ConnectorDefinition[] = [fakeConnector(), loginConnector]) {
  let now = NOW;
  const vault = new EncryptedCredentialVault(randomBytes(32), new InMemorySecretStore());
  const records = new InMemoryRecordStore();
  const service = new ConnectionService({
    connectors: new Registry("bağlantı türü", connectors),
    connections: new InMemoryConnectionStore(),
    pendingLogins: new InMemoryPendingLoginStore(),
    vault,
    syncedData: records,
    clock: { now: () => now },
  });
  const advanceMinutes = (minutes: number) => {
    now = new Date(now.getTime() + minutes * 60_000);
  };
  return { service, vault, records, advanceMinutes };
}

const stateOf = (url: string) => new URL(url).searchParams.get("state") ?? "";

test("anahtarla bağlanır ve anahtarı kasada saklar", async () => {
  const { service, vault } = createService();
  const connection = await service.connectWithKeys("isletme-1", "fake", { apiKey: "gecerli" });
  expect(await service.list("isletme-1")).toEqual([connection]);
  expect(await vault.read(connection.id)).toEqual({ apiKey: "gecerli" });
});

test("bağlantı kaydı anahtarı içermez", async () => {
  const { service } = createService();
  const connection = await service.connectWithKeys("isletme-1", "fake", { apiKey: "gecerli" });
  expect(JSON.stringify(connection)).not.toContain("gecerli");
});

test("kaynağın kabul etmediği anahtarı reddeder", async () => {
  const { service } = createService();
  await expect(service.connectWithKeys("isletme-1", "fake", { apiKey: "yanlis" })).rejects.toThrow(
    InvalidCredentialsError,
  );
  expect(await service.list("isletme-1")).toEqual([]);
});

test("eksik alanı adıyla bildirir", async () => {
  const { service } = createService();
  await expect(service.connectWithKeys("isletme-1", "fake", {})).rejects.toThrow(/API anahtarı/);
});

test("bir işletme başka işletmenin bağlantısını göremez ve kaldıramaz", async () => {
  const { service } = createService();
  const connection = await service.connectWithKeys("isletme-1", "fake", { apiKey: "gecerli" });
  expect(await service.list("isletme-2")).toEqual([]);
  await expect(service.disconnect("isletme-2", connection.id)).rejects.toThrow(NotFoundError);
});

test("bağlantı kaldırılınca anahtarı da silinir", async () => {
  const { service, vault } = createService();
  const connection = await service.connectWithKeys("isletme-1", "fake", { apiKey: "gecerli" });
  await service.disconnect("isletme-1", connection.id);
  expect(await service.list("isletme-1")).toEqual([]);
  await expect(vault.read(connection.id)).rejects.toThrow(NotFoundError);
});

test("bağlantı kaldırılınca çekilen verisi de silinir", async () => {
  const { service, records } = createService();
  const connection = await service.connectWithKeys("isletme-1", "fake", { apiKey: "gecerli" });
  const origin = { workspaceId: "isletme-1", connectionId: connection.id };
  await records.upsert(origin, "sales", [sale()]);
  await service.disconnect("isletme-1", connection.id);
  expect((await records.snapshot("isletme-1")).sales).toEqual([]);
});

test("giriş yaparak bağlanır", async () => {
  const { service } = createService();
  const url = await service.startLogin("isletme-1", "girisli", "https://panel.test/donus");
  const connection = await service.completeLogin("isletme-1", stateOf(url), "gecerli");
  expect(connection).toMatchObject({ workspaceId: "isletme-1", connectorId: "girisli" });
});

test("giriş bağlantısı ikinci kez kullanılamaz", async () => {
  const { service } = createService();
  const state = stateOf(await service.startLogin("isletme-1", "girisli", "https://panel.test/d"));
  await service.completeLogin("isletme-1", state, "gecerli");
  await expect(service.completeLogin("isletme-1", state, "gecerli")).rejects.toThrow(
    InvalidCredentialsError,
  );
});

test("başka işletmenin başlattığı giriş tamamlanamaz", async () => {
  const { service } = createService();
  const state = stateOf(await service.startLogin("isletme-1", "girisli", "https://panel.test/d"));
  await expect(service.completeLogin("isletme-2", state, "gecerli")).rejects.toThrow(
    InvalidCredentialsError,
  );
});

test("süresi dolan giriş tamamlanamaz", async () => {
  const { service, advanceMinutes } = createService();
  const state = stateOf(await service.startLogin("isletme-1", "girisli", "https://panel.test/d"));
  advanceMinutes(11);
  await expect(service.completeLogin("isletme-1", state, "gecerli")).rejects.toThrow(
    InvalidCredentialsError,
  );
});
