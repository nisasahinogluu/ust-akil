import type { Agent } from "../agents/agent.ts";
import { defaultAgents } from "../agents/index.ts";
import { ConnectionService } from "../connections/connection-service.ts";
import type { ConnectorDefinition } from "../connections/connector.ts";
import type { ConnectionStore, PendingLoginStore } from "../connections/ports.ts";
import type { RecordStore } from "../data/record-store.ts";
import { type SyncResult, SyncService } from "../data/sync-service.ts";
import { EncryptedCredentialVault } from "../infrastructure/encrypted-credential-vault.ts";
import {
  InMemoryConnectionStore,
  InMemoryPendingLoginStore,
  InMemoryRecordStore,
  InMemorySecretStore,
} from "../infrastructure/in-memory-stores.ts";
import type { SecretStore } from "../infrastructure/secret-store.ts";
import type { Reasoner } from "../mastermind/reasoner.ts";
import { defaultMetrics } from "../metrics/index.ts";
import type { MetricDefinition } from "../metrics/metric.ts";
import { defaultRules } from "../rules/index.ts";
import type { Rule } from "../rules/rule.ts";
import { type Clock, systemClock } from "../shared/clock.ts";
import { Registry } from "../shared/registry.ts";
import { analyze, type Report } from "./analyze.ts";

const DEFAULT_PERIOD_DAYS = 30;

export type Stores = {
  readonly connections: ConnectionStore;
  readonly pendingLogins: PendingLoginStore;
  readonly secrets: SecretStore;
  readonly records: RecordStore;
};

export type UstAkilOptions = {
  readonly connectors: readonly ConnectorDefinition[];
  readonly reasoner: Reasoner;
  /** Bağlantı anahtarlarını şifreleyen 32 baytlık anahtar. */
  readonly encryptionKey: Buffer;
  readonly metrics?: readonly MetricDefinition[];
  readonly rules?: readonly Rule[];
  readonly agents?: readonly Agent[];
  readonly stores?: Stores;
  readonly clock?: Clock;
  readonly periodDays?: number;
};

export type UstAkil = {
  readonly connections: ConnectionService;
  sync(workspaceId: string): Promise<SyncResult[]>;
  analyze(workspaceId: string): Promise<Report>;
};

/** Bütün parçaların birbirine bağlandığı tek yer. */
export function createUstAkil(options: UstAkilOptions): UstAkil {
  const clock = options.clock ?? systemClock;
  const stores = options.stores ?? createInMemoryStores();
  const connectors = new Registry("bağlantı türü", options.connectors);
  const vault = new EncryptedCredentialVault(options.encryptionKey, stores.secrets);
  const pipeline = {
    metrics: new Registry("ölçüm", options.metrics ?? defaultMetrics).list(),
    rules: new Registry("kural", options.rules ?? defaultRules).list(),
    agents: new Registry("ajan", options.agents ?? defaultAgents).list(),
    reasoner: options.reasoner,
  };
  const shared = { connectors, connections: stores.connections, vault, clock };
  const syncService = new SyncService({ ...shared, records: stores.records });

  return {
    connections: new ConnectionService({
      ...shared,
      pendingLogins: stores.pendingLogins,
      syncedData: stores.records,
    }),
    sync: (workspaceId) => syncService.syncAll(workspaceId),
    analyze: async (workspaceId) => {
      const snapshot = await stores.records.snapshot(workspaceId);
      const period = { end: clock.now(), days: options.periodDays ?? DEFAULT_PERIOD_DAYS };
      return analyze(snapshot, period, pipeline);
    },
  };
}

function createInMemoryStores(): Stores {
  return {
    connections: new InMemoryConnectionStore(),
    pendingLogins: new InMemoryPendingLoginStore(),
    secrets: new InMemorySecretStore(),
    records: new InMemoryRecordStore(),
  };
}
