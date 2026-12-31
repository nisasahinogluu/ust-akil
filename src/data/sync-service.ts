import type { Connection } from "../connections/connection.ts";
import type { ConnectorDefinition } from "../connections/connector.ts";
import type { ConnectionStore, CredentialVault } from "../connections/ports.ts";
import type { Clock } from "../shared/clock.ts";
import { describeError } from "../shared/errors.ts";
import type { Registry } from "../shared/registry.ts";
import type { RecordStore } from "./record-store.ts";
import { validateRecords } from "./validate-records.ts";

export type SyncResult =
  | {
      readonly status: "synced";
      readonly connectionId: string;
      readonly savedCount: number;
      readonly rejectedCount: number;
    }
  | { readonly status: "failed"; readonly connectionId: string; readonly reason: string };

type Dependencies = {
  readonly connectors: Registry<ConnectorDefinition>;
  readonly connections: ConnectionStore;
  readonly vault: CredentialVault;
  readonly records: RecordStore;
  readonly clock: Clock;
};

export class SyncService {
  readonly #deps: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#deps = dependencies;
  }

  async syncAll(workspaceId: string): Promise<SyncResult[]> {
    const connections = await this.#deps.connections.list(workspaceId);
    return Promise.all(connections.map((connection) => this.#syncSafely(connection)));
  }

  async #syncSafely(connection: Connection): Promise<SyncResult> {
    try {
      return await this.#sync(connection);
    } catch (error) {
      return { status: "failed", connectionId: connection.id, reason: describeError(error) };
    }
  }

  async #sync(connection: Connection): Promise<SyncResult> {
    const startedAt = this.#deps.clock.now();
    const connector = this.#deps.connectors.get(connection.connectorId);
    const credentials = await this.#deps.vault.read(connection.id);
    const origin = { workspaceId: connection.workspaceId, connectionId: connection.id };
    let savedCount = 0;
    let rejectedCount = 0;

    for await (const batch of connector.pull({ credentials, since: connection.lastSyncedAt })) {
      const validated = validateRecords(batch.kind, batch.records);
      await this.#deps.records.upsert(origin, batch.kind, validated.accepted);
      savedCount += validated.accepted.length;
      rejectedCount += validated.rejectedCount;
    }

    await this.#deps.connections.save({ ...connection, lastSyncedAt: startedAt });
    return { status: "synced", connectionId: connection.id, savedCount, rejectedCount };
  }
}
