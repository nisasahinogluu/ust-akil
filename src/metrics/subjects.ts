import type { Channel } from "../domain/channel.ts";

export type ChannelSubject = { readonly sku: string; readonly channel: Channel };
export type LocationSubject = ChannelSubject & { readonly locationId: string };

export function channelSubject({ sku, channel }: ChannelSubject): ChannelSubject {
  return { sku, channel };
}

export function locationSubject({ sku, channel, locationId }: LocationSubject): LocationSubject {
  return { sku, channel, locationId };
}
