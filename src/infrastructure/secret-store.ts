/** Şifrelenmiş metnin durduğu yer. İçeriğin ne olduğunu bilmez. */
export type SecretStore = {
  set(key: string, value: string): Promise<void>;
  get(key: string): Promise<string | undefined>;
  delete(key: string): Promise<void>;
};
