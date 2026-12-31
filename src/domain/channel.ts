import { z } from "zod";

export const channelSchema = z.enum(["wholesale", "retail", "website", "marketplace"]);
export type Channel = z.infer<typeof channelSchema>;
