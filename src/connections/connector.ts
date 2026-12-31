import type { RecordKind } from "../domain/records.ts";

export type Credentials = Readonly<Record<string, string>>;

export type CredentialField = {
  readonly name: string;
  readonly label: string;
  readonly secret: boolean;
};

/** Kullanıcı kaynağın panelinden aldığı anahtarları girer. */
export type KeyAuth = {
  readonly type: "keys";
  readonly fields: readonly CredentialField[];
};

/** Kullanıcı kaynağın kendi giriş sayfasında izin verir (OAuth). */
export type LoginAuth = {
  readonly type: "login";
  loginUrl(request: { state: string; redirectUri: string }): string;
  exchangeCode(grant: { code: string; redirectUri: string }): Promise<Credentials>;
};

export type PullRequest = {
  readonly credentials: Credentials;
  /** Son başarılı çekimin başladığı an; ilk çekimde yoktur. */
  readonly since: Date | undefined;
};

/** Kayıtlar `unknown` gelir: dış kaynağa güvenilmez, veri katmanı doğrular. */
export type SyncBatch = {
  readonly kind: RecordKind;
  readonly records: readonly unknown[];
};

export type ConnectorCategory = "marketplace" | "website" | "analytics" | "erp";

/** Bir veri kaynağının sisteme takılmak için sağlaması gereken her şey. */
export type ConnectorDefinition = {
  readonly id: string;
  readonly name: string;
  readonly category: ConnectorCategory;
  readonly provides: readonly RecordKind[];
  readonly auth: KeyAuth | LoginAuth;
  verify(credentials: Credentials): Promise<boolean>;
  pull(request: PullRequest): AsyncIterable<SyncBatch>;
};
