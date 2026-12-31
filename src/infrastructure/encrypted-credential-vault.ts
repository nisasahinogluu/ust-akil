import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type { Credentials } from "../connections/connector.ts";
import type { CredentialVault } from "../connections/ports.ts";
import { NotFoundError, UstAkilError } from "../shared/errors.ts";
import type { SecretStore } from "./secret-store.ts";

const ALGORITHM = "aes-256-gcm";
const KEY_BYTES = 32;
const IV_BYTES = 12;
const TAG_BYTES = 16;

/**
 * Anahtarları AES-256-GCM ile şifreleyip saklar. Bağlantı kimliği şifrelemeye
 * dahildir; bir bağlantının verisi başka bir bağlantının altında açılamaz.
 */
export class EncryptedCredentialVault implements CredentialVault {
  readonly #key: Buffer;
  readonly #store: SecretStore;

  constructor(key: Buffer, store: SecretStore) {
    if (key.length !== KEY_BYTES) {
      throw new UstAkilError(`Şifreleme anahtarı ${KEY_BYTES} bayt olmalı`);
    }
    this.#key = key;
    this.#store = store;
  }

  async save(connectionId: string, credentials: Credentials): Promise<void> {
    await this.#store.set(connectionId, this.#encrypt(connectionId, JSON.stringify(credentials)));
  }

  async read(connectionId: string): Promise<Credentials> {
    const encrypted = await this.#store.get(connectionId);
    if (!encrypted) throw new NotFoundError(`Bağlantının anahtarı bulunamadı: ${connectionId}`);
    return JSON.parse(this.#decrypt(connectionId, encrypted));
  }

  async remove(connectionId: string): Promise<void> {
    await this.#store.delete(connectionId);
  }

  #encrypt(connectionId: string, plainText: string): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, this.#key, iv, { authTagLength: TAG_BYTES });
    cipher.setAAD(Buffer.from(connectionId));
    const body = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
  }

  #decrypt(connectionId: string, encoded: string): string {
    const payload = Buffer.from(encoded, "base64");
    const iv = payload.subarray(0, IV_BYTES);
    const tag = payload.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
    const body = payload.subarray(IV_BYTES + TAG_BYTES);
    const decipher = createDecipheriv(ALGORITHM, this.#key, iv, { authTagLength: TAG_BYTES });
    decipher.setAAD(Buffer.from(connectionId));
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
  }
}
