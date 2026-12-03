import { Redis } from "@upstash/redis";

/**
 * Tiny key-value store. Uses Upstash Redis when its env vars are set (on Vercel),
 * otherwise an in-memory map so the app runs locally with zero setup.
 */
interface KV {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
}

const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

function redisKV(): KV {
  const redis = new Redis({ url: url!, token: token! });
  return {
    async get<T>(key: string) {
      return (await redis.get<T>(key)) ?? null;
    },
    async set<T>(key: string, value: T, ttl?: number) {
      if (ttl) await redis.set(key, value, { ex: ttl });
      else await redis.set(key, value);
    },
    async del(key: string) {
      await redis.del(key);
    },
  };
}

type Entry = { value: string; expires?: number };
const globalStore = globalThis as unknown as { __accesstapMem?: Map<string, Entry> };

function memoryKV(): KV {
  const mem = (globalStore.__accesstapMem ??= new Map());
  return {
    async get<T>(key: string) {
      const e = mem.get(key);
      if (!e) return null;
      if (e.expires && e.expires < Date.now()) {
        mem.delete(key);
        return null;
      }
      return JSON.parse(e.value) as T;
    },
    async set<T>(key: string, value: T, ttl?: number) {
      mem.set(key, { value: JSON.stringify(value), expires: ttl ? Date.now() + ttl * 1000 : undefined });
    },
    async del(key: string) {
      mem.delete(key);
    },
  };
}

export const kv: KV = url && token ? redisKV() : memoryKV();
export const usingRedis = Boolean(url && token);
