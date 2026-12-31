import { randomBytes } from "node:crypto";
import { expect, test } from "vitest";
import { EncryptedCredentialVault } from "../src/infrastructure/encrypted-credential-vault.ts";
import { InMemorySecretStore } from "../src/infrastructure/in-memory-stores.ts";

function createVault() {
  const store = new InMemorySecretStore();
  return { store, vault: new EncryptedCredentialVault(randomBytes(32), store) };
}

test("sakladığı anahtarı geri verir", async () => {
  const { vault } = createVault();
  await vault.save("baglanti-1", { apiKey: "cok-gizli" });
  expect(await vault.read("baglanti-1")).toEqual({ apiKey: "cok-gizli" });
});

test("anahtarı depoya düz metin yazmaz", async () => {
  const { store, vault } = createVault();
  await vault.save("baglanti-1", { apiKey: "cok-gizli" });
  expect(await store.get("baglanti-1")).not.toContain("cok-gizli");
});

test("bir bağlantının şifreli verisi başka bağlantıya taşınamaz", async () => {
  const { store, vault } = createVault();
  await vault.save("baglanti-1", { apiKey: "cok-gizli" });
  await store.set("baglanti-2", (await store.get("baglanti-1")) ?? "");
  await expect(vault.read("baglanti-2")).rejects.toThrow();
});

test("32 bayt olmayan şifreleme anahtarını reddeder", () => {
  expect(() => new EncryptedCredentialVault(randomBytes(16), new InMemorySecretStore())).toThrow(
    /32 bayt/,
  );
});
