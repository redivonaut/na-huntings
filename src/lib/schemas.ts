// Zod schemas for validating parsed Google Sheet data.
import { z } from 'zod';

export const RelayerSchema = z.object({
  name: z.string().min(1),
  dc: z
    .string()
    .trim()
    .pipe(z.enum(['Aether', 'Crystal', 'Dynamis', 'Primal'])),
  world: z.string().min(1),
});

export const DcStatSchema = z.object({
  dc: z.string(),
  relayers: z.number().positive(),
  percent: z.number(),
});

export const WorldStatSchema = z.object({
  dc: z.string(),
  world: z.string(),
  relayers: z.number().nonnegative(),
  percentDc: z.number(),
  percentTotal: z.number(),
});

export const StatsSchema = z.object({
  totalRelayers: z.number().positive(),
  coveredWorlds: z.number().positive(),
  activeDataCenters: z.number().min(1).max(4),
  byDc: z.array(DcStatSchema),
  worlds: z.array(WorldStatSchema),
  updatedAt: z.string().optional(),
});

export const RelayersResponseSchema = z.object({
  total: z.number().nonnegative(),
  relayers: z.array(RelayerSchema),
  updatedAt: z.string().optional(),
});

export const JoinStatusSchema = z.object({
  configured: z.boolean(),
  method: z.union([z.literal('webhook'), z.literal('kv'), z.null()]).nullable(),
});

export type Relayer = z.infer<typeof RelayerSchema>;
export type DcStat = z.infer<typeof DcStatSchema>;
export type WorldStat = z.infer<typeof WorldStatSchema>;
export type Stats = z.infer<typeof StatsSchema>;
export type RelayersResponse = z.infer<typeof RelayersResponseSchema>;
export type JoinStatus = z.infer<typeof JoinStatusSchema>;
