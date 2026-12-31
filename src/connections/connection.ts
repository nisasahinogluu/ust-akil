/** Bir işletmenin bağladığı kaynak. Anahtar burada değil, kasada durur. */
export type Connection = {
  readonly id: string;
  readonly workspaceId: string;
  readonly connectorId: string;
  readonly connectedAt: Date;
  readonly lastSyncedAt?: Date;
};
