import { randomUUID } from "node:crypto";
import { type Clock, MINUTE_MS } from "../shared/clock.ts";
import { InvalidCredentialsError, NotFoundError } from "../shared/errors.ts";
import type { Registry } from "../shared/registry.ts";
import type { Connection } from "./connection.ts";
import type { ConnectorDefinition, Credentials, KeyAuth, LoginAuth } from "./connector.ts";
import type {
  ConnectionStore,
  CredentialVault,
  PendingLoginStore,
  SyncedDataRemover,
} from "./ports.ts";

const LOGIN_LIFETIME_MS = 10 * MINUTE_MS;

type Dependencies = {
  readonly connectors: Registry<ConnectorDefinition>;
  readonly connections: ConnectionStore;
  readonly pendingLogins: PendingLoginStore;
  readonly vault: CredentialVault;
  readonly syncedData: SyncedDataRemover;
  readonly clock: Clock;
};

export class ConnectionService {
  readonly #deps: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#deps = dependencies;
  }

  /** "Bağlantılar" ekranında gösterilecek, bağlanabilir kaynaklar. */
  availableConnectors(): ConnectorDefinition[] {
    return this.#deps.connectors.list();
  }

  list(workspaceId: string): Promise<Connection[]> {
    return this.#deps.connections.list(workspaceId);
  }

  async connectWithKeys(
    workspaceId: string,
    connectorId: string,
    credentials: Credentials,
  ): Promise<Connection> {
    const connector = this.#deps.connectors.get(connectorId);
    assertFieldsFilled(keyAuthOf(connector), credentials);
    return this.#establish(workspaceId, connector, credentials);
  }

  async startLogin(workspaceId: string, connectorId: string, redirectUri: string): Promise<string> {
    const auth = loginAuthOf(this.#deps.connectors.get(connectorId));
    const state = randomUUID();
    const expiresAt = new Date(this.#deps.clock.now().getTime() + LOGIN_LIFETIME_MS);
    await this.#deps.pendingLogins.save({
      state,
      workspaceId,
      connectorId,
      redirectUri,
      expiresAt,
    });
    return auth.loginUrl({ state, redirectUri });
  }

  async completeLogin(workspaceId: string, state: string, code: string): Promise<Connection> {
    const login = await this.#deps.pendingLogins.take(state);
    if (!login || login.workspaceId !== workspaceId || login.expiresAt <= this.#deps.clock.now()) {
      throw new InvalidCredentialsError("Giriş isteği geçersiz veya süresi dolmuş");
    }
    const connector = this.#deps.connectors.get(login.connectorId);
    const credentials = await loginAuthOf(connector).exchangeCode({
      code,
      redirectUri: login.redirectUri,
    });
    return this.#establish(workspaceId, connector, credentials);
  }

  async disconnect(workspaceId: string, connectionId: string): Promise<void> {
    const connection = await this.#deps.connections.find(workspaceId, connectionId);
    if (!connection) throw new NotFoundError(`Bağlantı bulunamadı: ${connectionId}`);
    await this.#deps.vault.remove(connectionId);
    await this.#deps.syncedData.removeConnection({ workspaceId, connectionId });
    await this.#deps.connections.remove(workspaceId, connectionId);
  }

  async #establish(
    workspaceId: string,
    connector: ConnectorDefinition,
    credentials: Credentials,
  ): Promise<Connection> {
    if (!(await connector.verify(credentials))) {
      throw new InvalidCredentialsError(`${connector.name} bu bilgileri kabul etmedi`);
    }
    const connection: Connection = {
      id: randomUUID(),
      workspaceId,
      connectorId: connector.id,
      connectedAt: this.#deps.clock.now(),
    };
    await this.#deps.vault.save(connection.id, credentials);
    await this.#deps.connections.save(connection);
    return connection;
  }
}

function keyAuthOf(connector: ConnectorDefinition): KeyAuth {
  if (connector.auth.type !== "keys") {
    throw new InvalidCredentialsError(`${connector.name} anahtarla değil, girişle bağlanır`);
  }
  return connector.auth;
}

function loginAuthOf(connector: ConnectorDefinition): LoginAuth {
  if (connector.auth.type !== "login") {
    throw new InvalidCredentialsError(`${connector.name} girişle değil, anahtarla bağlanır`);
  }
  return connector.auth;
}

function assertFieldsFilled(auth: KeyAuth, credentials: Credentials): void {
  const missing = auth.fields.filter((field) => !credentials[field.name]?.trim());
  if (missing.length > 0) {
    const labels = missing.map((field) => field.label).join(", ");
    throw new InvalidCredentialsError(`Eksik alan: ${labels}`);
  }
}
