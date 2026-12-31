import type { Connection } from "../connections/connection.ts";
import type { ConnectionStore, PendingLogin, PendingLoginStore } from "../connections/ports.ts";
import type { RecordOrigin, RecordStore } from "../data/record-store.ts";
import {
  type RecordKind,
  type RecordTypes,
  recordDefinitions,
  type Snapshot,
} from "../domain/records.ts";
import type { SecretStore } from "./secret-store.ts";

// Geliştirme ve testler için. Süreç kapanınca veri silinir; canlı kullanımda
// aynı arayüzleri uygulayan veritabanı depoları takılmalıdır.

export class InMemoryConnectionStore implements ConnectionStore {
  readonly #connections = new Map<string, Connection>();

  async save(connection: Connection): Promise<void> {
    this.#connections.set(connection.id, connection);
  }

  async find(workspaceId: string, connectionId: string): Promise<Connection | undefined> {
    const connection = this.#connections.get(connectionId);
    return connection?.workspaceId === workspaceId ? connection : undefined;
  }

  async list(workspaceId: string): Promise<Connection[]> {
    return [...this.#connections.values()].filter((item) => item.workspaceId === workspaceId);
  }

  async remove(workspaceId: string, connectionId: string): Promise<void> {
    if (await this.find(workspaceId, connectionId)) this.#connections.delete(connectionId);
  }
}

export class InMemoryPendingLoginStore implements PendingLoginStore {
  readonly #logins = new Map<string, PendingLogin>();

  async save(login: PendingLogin): Promise<void> {
    this.#logins.set(login.state, login);
  }

  async take(state: string): Promise<PendingLogin | undefined> {
    const login = this.#logins.get(state);
    this.#logins.delete(state);
    return login;
  }
}

export class InMemorySecretStore implements SecretStore {
  readonly #secrets = new Map<string, string>();

  async set(key: string, value: string): Promise<void> {
    this.#secrets.set(key, value);
  }

  async get(key: string): Promise<string | undefined> {
    return this.#secrets.get(key);
  }

  async delete(key: string): Promise<void> {
    this.#secrets.delete(key);
  }
}

type RecordTables = { readonly [Kind in RecordKind]: Map<string, RecordTypes[Kind]> };
type ConnectionRecords = { readonly origin: RecordOrigin; readonly tables: RecordTables };

export class InMemoryRecordStore implements RecordStore {
  readonly #byConnection = new Map<string, ConnectionRecords>();

  async upsert<Kind extends RecordKind>(
    origin: RecordOrigin,
    kind: Kind,
    records: readonly RecordTypes[Kind][],
  ): Promise<void> {
    const table = this.#tablesOf(origin)[kind];
    const { keyOf } = recordDefinitions[kind];
    for (const record of records) table.set(keyOf(record), record);
  }

  async snapshot(workspaceId: string): Promise<Snapshot> {
    const tables = [...this.#byConnection.values()]
      .filter((entry) => entry.origin.workspaceId === workspaceId)
      .map((entry) => entry.tables);
    return {
      products: tables.flatMap((table) => [...table.products.values()]),
      sales: tables.flatMap((table) => [...table.sales.values()]),
      stock: tables.flatMap((table) => [...table.stock.values()]),
      traffic: tables.flatMap((table) => [...table.traffic.values()]),
    };
  }

  async removeConnection(origin: RecordOrigin): Promise<void> {
    this.#byConnection.delete(origin.connectionId);
  }

  #tablesOf(origin: RecordOrigin): RecordTables {
    const existing = this.#byConnection.get(origin.connectionId);
    if (existing) return existing.tables;
    const tables = { products: new Map(), sales: new Map(), stock: new Map(), traffic: new Map() };
    this.#byConnection.set(origin.connectionId, { origin, tables });
    return tables;
  }
}
