import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)), quiet: true });

const boolean = z.enum(['true', 'false']).transform(value => value === 'true');
export const env = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32).refine(value => !value.startsWith('replace-with-'), 'Supply a random JWT secret.'),
  SESSION_COOKIE_SECURE: boolean.optional(),
  DEMO_MODE: boolean.optional(),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(1).optional(),
}).parse(process.env);
