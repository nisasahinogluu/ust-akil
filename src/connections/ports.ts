import type { Connection } from "./connection.ts";
import type { Credentials } from "./connector.ts";

export type ConnectionStore = {
  save(connection: Connection): Promise<void>;
  find(workspaceId: string, connectionId: string): Promise<Connection | undefined>;
  list(workspaceId: string): Promise<Connection[]>;
  remove(workspaceId: string, connectionId: string): Promise<void>;
};

export type CredentialVault = {
  save(connectionId: string, credentials: Credentials): Promise<void>;
  read(connectionId: string): Promise<Credentials>;
  remove(connectionId: string): Promise<void>;
};

export type PendingLogin = {
  readonly state: string;
  readonly workspaceId: string;
  readonly connectorId: string;
  readonly redirectUri: string;
  readonly expiresAt: Date;
};

export type PendingLoginStore = {
  save(login: PendingLogin): Promise<void>;
  /** Kaydı okur ve siler; aynı giriş ikinci kez kullanılamaz. */
  take(state: string): Promise<PendingLogin | undefined>;
};

/** Bir bağlantıdan çekilmiş verinin silinmesi; bağlantı kaldırılınca kullanılır. */
export type SyncedDataRemover = {
  removeConnection(origin: { workspaceId: string; connectionId: string }): Promise<void>;
};
